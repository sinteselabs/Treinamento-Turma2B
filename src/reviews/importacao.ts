// Importação inicial de avaliações (02-03). Ao registrar um estabelecimento, traz do
// Google as avaliações dos últimos 90 dias como "antigas": entram nas métricas e nunca na
// fila da IA. Grava página por página; se falhar no meio, o que entrou fica, e importar de
// novo continua sem duplicar. Só termina (e grava a hora) quando todas as páginas entraram.
import { lerCredencial } from "../data/credenciais";
import type { ClienteGoogle } from "../google/cliente";
import { ErroGoogle, type TipoDeErroGoogle } from "../google/erros";
import { registrar } from "../google/redacao";
import {
  contarGuardadas,
  gravarAvaliacoes,
  limiteDeGuarda,
  type Banco,
} from "./gravacao";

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
      motivo: "sem-credencial" | TipoDeErroGoogle;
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
): Promise<ResultadoDaImportacao> {
  const { rows } = await banco.query(
    `select perfil_google as local, importacao_concluida_em as concluida,
            importacao_diferenca as diferenca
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

  const limite = limiteDeGuarda(agora());
  let importadas = 0;
  let listadas = 0;
  const noPeriodo: string[] = [];
  try {
    const acesso = await acessoDoEstabelecimento(
      banco,
      google,
      estabelecimentoId,
    );
    if (!acesso) return { ok: false, motivo: "sem-credencial", importadas };
    let pagina: string | undefined;
    do {
      const r = await google.listarAvaliacoes(acesso, {
        local: loja.local,
        desde: limite,
        pagina,
      });
      // O Google filtra pela data de alteração: uma avaliação antiga editada há pouco
      // vem na lista, mas tem mais de 90 dias e não é guardada.
      const dentro = r.avaliacoes.filter((a) => a.data >= limite);
      listadas += r.listadas - (r.avaliacoes.length - dentro.length);
      noPeriodo.push(...dentro.map((a) => a.id));
      importadas += await gravarAvaliacoes(
        banco,
        estabelecimentoId,
        dentro,
        () => "antiga",
      );
      pagina = r.proximaPagina ?? undefined;
    } while (pagina);
  } catch (erro) {
    if (!(erro instanceof ErroGoogle)) throw erro;
    if (erro.tipo === "credencial-revogada")
      await marcarDesconectado(banco, estabelecimentoId);
    registrar("importação inicial interrompida", {
      estabelecimento: estabelecimentoId,
      motivo: erro.tipo,
      importadas,
    });
    return { ok: false, motivo: erro.tipo, importadas };
  }

  const guardadas = await contarGuardadas(banco, estabelecimentoId, noPeriodo);
  const diferenca = Math.max(0, listadas - guardadas);
  await banco.query(
    `update estabelecimentos
        set importacao_concluida_em = $2, ultima_atualizacao = $2,
            importacao_diferenca = $3
      where id = $1`,
    [estabelecimentoId, agora(), diferenca],
  );
  if (diferenca > 0)
    registrar("importação inicial com diferença", {
      estabelecimento: estabelecimentoId,
      listadasPeloGoogle: listadas,
      guardadas,
      diferenca,
    });
  return { ok: true, jaConcluida: false, importadas, diferenca };
}

/**
 * Para rodar depois da resposta (`after` do Next): nunca lança. Uma falha fica no log e
 * a importação continua na próxima rodada da recepção (02-04).
 */
export async function importarSemFalhar(
  abrirBanco: () => Banco,
  google: () => ClienteGoogle,
  estabelecimentoId: string,
): Promise<void> {
  try {
    await importarAvaliacoesIniciais(abrirBanco(), google(), estabelecimentoId);
  } catch (erro) {
    registrar("importação inicial falhou", {
      estabelecimento: estabelecimentoId,
      erro: erro instanceof Error ? erro.name : "desconhecido",
    });
  }
}
