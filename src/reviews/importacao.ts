// Importação inicial de avaliações (02-03). Ao registrar um estabelecimento, traz do
// Google as avaliações dos últimos 90 dias como "antigas": entram nas métricas e nunca na
// fila da IA. Grava página por página e guarda a próxima: se falhar ou parar no meio, o que
// entrou fica, e importar de novo continua dali sem duplicar (#47). Só termina (e grava a
// hora) quando todas as páginas entraram.
import { lerCredencial } from "../data/credenciais";
import type { Avaliacao, ClienteGoogle } from "../google/cliente";
import { ErroGoogle, type TipoDeErroGoogle } from "../google/erros";
import { registrar } from "../google/redacao";
import {
  contarGuardadas,
  gravarAvaliacoes,
  limiteDeGuarda,
  situacaoDaNova,
  type Banco,
} from "./gravacao";
import { destravar, travar } from "./trava";

/**
 * Páginas lidas logo depois do registro (1.000 avaliações): bem dentro do vencimento da
 * trava. O resto, se houver, a recepção continua.
 */
export const PAGINAS_APOS_O_REGISTRO = 20;

export type ResultadoDaImportacao =
  | {
      ok: true;
      /** Já tinha terminado antes: nada foi pedido ao Google. */
      jaConcluida: boolean;
      importadas: number;
      diferenca: number;
    }
  | {
      ok: false;
      /** `pausada`: chegou ao limite de páginas da rodada e continua na próxima. */
      motivo: "sem-credencial" | "pausada" | TipoDeErroGoogle;
      importadas: number;
    };

/** Marca o estabelecimento como desconectado: o Google recusou a credencial (UC-02). */
export async function marcarDesconectado(
  banco: Banco,
  estabelecimentoId: string,
): Promise<void> {
  await banco.query(
    "update estabelecimentos set situacao = 'desconectado' where id = $1",
    [estabelecimentoId],
  );
}

/** Token de acesso do estabelecimento, a partir da credencial guardada; null sem ela. */
export async function acessoDoEstabelecimento(
  banco: Banco,
  google: ClienteGoogle,
  estabelecimentoId: string,
): Promise<string | null> {
  const renovacao = await lerCredencial(banco, estabelecimentoId);
  return renovacao ? (await google.renovarAcesso(renovacao)).acesso : null;
}

export async function importarAvaliacoesIniciais(
  banco: Banco,
  google: ClienteGoogle,
  estabelecimentoId: string,
  agora: () => Date = () => new Date(),
  /** Quantas páginas ler nesta chamada; sem limite quando ausente. */
  maxPaginas = Infinity,
): Promise<ResultadoDaImportacao> {
  const { rows } = await banco.query(
    `select perfil_google as local, importacao_concluida_em as concluida,
            importacao_diferenca as diferenca, importacao_iniciada_em as iniciada,
            importacao_pagina as pagina
       from estabelecimentos where id = $1`,
    [estabelecimentoId],
  );
  const loja = rows[0];
  if (!loja) throw new Error("Estabelecimento não encontrado.");
  if (loja.concluida)
    return {
      ok: true,
      jaConcluida: true,
      importadas: 0,
      diferenca: loja.diferenca ?? 0,
    };

  // O começo fica guardado entre rodadas (#47); o corte de 90 dias, não: é contado de
  // agora, para uma importação retomada semanas depois não guardar o que já passou (D-005).
  const iniciada: Date = loja.iniciada ?? agora();
  // Sem página guardada, começa do início: a contagem da diferença também.
  if (!loja.pagina)
    await banco.query(
      `update estabelecimentos set importacao_iniciada_em = $2, importacao_diferenca = 0
        where id = $1`,
      [estabelecimentoId, iniciada],
    );
  const limite = limiteDeGuarda(agora());
  // Criada depois do começo da importação, já é nova: vai para a fila da IA.
  const situacao = (a: Avaliacao) =>
    a.data >= iniciada ? situacaoDaNova(a) : "antiga";
  let pagina: string | undefined = loja.pagina ?? undefined;
  let importadas = 0;
  let lidas = 0;
  try {
    const acesso = await acessoDoEstabelecimento(
      banco,
      google,
      estabelecimentoId,
    );
    if (!acesso) return { ok: false, motivo: "sem-credencial", importadas };
    do {
      if (lidas++ === maxPaginas)
        return { ok: false, motivo: "pausada", importadas };
      const r = await google.listarAvaliacoes(acesso, {
        local: loja.local,
        desde: limite,
        pagina,
      });
      // O Google filtra pela data de alteração: uma avaliação antiga editada há pouco
      // vem na lista, mas tem mais de 90 dias e não é guardada.
      const dentro = r.avaliacoes.filter((a) => a.data >= limite);
      // `listadas` só conta as criadas desde o corte, convertidas ou não.
      const listadas = r.listadas;
      importadas += await gravarAvaliacoes(
        banco,
        estabelecimentoId,
        dentro,
        situacao,
      );
      const guardadas = await contarGuardadas(
        banco,
        estabelecimentoId,
        dentro.map((a) => a.id),
      );
      pagina = r.proximaPagina ?? undefined;
      // Guarda o avanço a cada página: a próxima chamada continua daqui.
      await banco.query(
        `update estabelecimentos
            set importacao_pagina = $2,
                importacao_diferenca = importacao_diferenca + $3
          where id = $1`,
        [estabelecimentoId, pagina ?? null, Math.max(0, listadas - guardadas)],
      );
    } while (pagina);
  } catch (erro) {
    if (!(erro instanceof ErroGoogle)) throw erro;
    if (erro.tipo === "credencial-revogada")
      await marcarDesconectado(banco, estabelecimentoId);
    // Página recusada (por exemplo, vencida): a próxima chamada recomeça do início.
    if (erro.tipo === "inesperado")
      await banco.query(
        `update estabelecimentos set importacao_pagina = null where id = $1`,
        [estabelecimentoId],
      );
    registrar("importação inicial interrompida", {
      estabelecimento: estabelecimentoId,
      motivo: erro.tipo,
      importadas,
    });
    return { ok: false, motivo: erro.tipo, importadas };
  }

  // A recepção lê a partir do começo da importação: o que chegou durante ela não se perde.
  const { rows: fim } = await banco.query(
    `update estabelecimentos
        set importacao_concluida_em = $2, ultima_atualizacao = $3
      where id = $1
     returning importacao_diferenca as diferenca`,
    [estabelecimentoId, agora(), iniciada],
  );
  const diferenca: number = fim[0].diferenca;
  if (diferenca > 0)
    registrar("importação inicial com diferença", {
      estabelecimento: estabelecimentoId,
      diferenca,
    });
  return { ok: true, jaConcluida: false, importadas, diferenca };
}

/**
 * Para rodar depois da resposta (`after` do Next): nunca lança. Pega a mesma trava da
 * recepção; se uma rodada já está lendo o estabelecimento, deixa com ela. Uma falha fica
 * no log e a importação continua na próxima rodada da recepção (02-04).
 */
export async function importarSemFalhar(
  abrirBanco: () => Banco,
  google: () => ClienteGoogle,
  estabelecimentoId: string,
): Promise<void> {
  try {
    const b = abrirBanco();
    const vence = await travar(b, estabelecimentoId);
    if (!vence) return;
    try {
      await importarAvaliacoesIniciais(
        b,
        google(),
        estabelecimentoId,
        undefined,
        PAGINAS_APOS_O_REGISTRO,
      );
    } finally {
      await destravar(b, estabelecimentoId, vence);
    }
  } catch (erro) {
    registrar("importação inicial falhou", {
      estabelecimento: estabelecimentoId,
      erro: erro instanceof Error ? erro.name : "desconhecido",
    });
  }
}
