// Recepção periódica de avaliações (02-04). Cada rodada lê, em todos os estabelecimentos
// conectados, as avaliações novas ou alteradas desde a última atualização e as grava como
// "pendentes" (fila da IA, 03-02) ou "respondidas", se o dono já respondeu no Google.
// Uma trava com vencimento, no banco, impede que duas rodadas leiam o mesmo ao mesmo tempo.
import type { Avaliacao, ClienteGoogle } from "../google/cliente";
import { ErroGoogle } from "../google/erros";
import { registrar } from "../google/redacao";
import {
  gravarAvaliacoes,
  limiteDeGuarda,
  situacaoDaNova,
  type Banco,
} from "./gravacao";
import {
  acessoDoEstabelecimento,
  importarAvaliacoesIniciais,
  marcarDesconectado,
} from "./importacao";
import { destravar, travar } from "./trava";

/** Páginas da importação inicial lidas por rodada: 10 de 50 avaliações. */
export const PAGINAS_DE_IMPORTACAO_POR_RODADA = 10;

/** Volta um pouco antes da última leitura: o que chegou no meio dela não se perde. */
export const MARGEM_MS = 15 * 60 * 1000;

/** Desde quando ler: a última atualização menos a margem, nunca antes de 90 dias. */
export function desdeDaLeitura(ultima: Date | null, agora: Date): Date {
  const limite = limiteDeGuarda(agora);
  if (!ultima) return limite;
  const desde = new Date(ultima.getTime() - MARGEM_MS);
  return desde > limite ? desde : limite;
}

export type ResultadoDoEstabelecimento =
  | { situacao: "lido"; novas: number }
  | { situacao: "importacao" }
  | { situacao: "ocupado" }
  | { situacao: "desconectado" }
  | { situacao: "falhou"; motivo: string };

/** Lê e grava as avaliações novas de um estabelecimento, se ninguém já estiver lendo. */
export async function receberDoEstabelecimento(
  banco: Banco,
  google: ClienteGoogle,
  estabelecimentoId: string,
  agora: () => Date = () => new Date(),
): Promise<ResultadoDoEstabelecimento> {
  const vence = await travar(banco, estabelecimentoId);
  if (!vence) return { situacao: "ocupado" };
  try {
    return await ler(banco, google, estabelecimentoId, agora);
  } finally {
    await destravar(banco, estabelecimentoId, vence);
  }
}

async function ler(
  banco: Banco,
  google: ClienteGoogle,
  id: string,
  agora: () => Date,
): Promise<ResultadoDoEstabelecimento> {
  const { rows } = await banco.query(
    `select perfil_google as local, situacao, ultima_atualizacao as ultima,
            importacao_concluida_em as importada,
            importacao_iniciada_em as iniciada
       from estabelecimentos where id = $1`,
    [id],
  );
  const loja = rows[0];
  if (!loja || loja.situacao !== "conectado")
    return { situacao: "desconectado" };
  // A importação inicial não terminou: continua de onde parou (02-03), com um limite de
  // páginas por rodada para não tomar o tempo dos outros estabelecimentos (#47).
  if (!loja.importada) {
    const r = await importarAvaliacoesIniciais(
      banco,
      google,
      id,
      agora,
      PAGINAS_DE_IMPORTACAO_POR_RODADA,
    );
    if (r.ok || r.motivo === "pausada") return { situacao: "importacao" };
    // A importação já marcou desconectado e registrou o motivo no log.
    if (r.motivo === "credencial-revogada") return { situacao: "desconectado" };
    return { situacao: "falhou", motivo: r.motivo };
  }

  // A hora é a do começo da leitura: o que chegar durante ela entra na próxima.
  const inicio = agora();
  const limite = limiteDeGuarda(inicio);
  // Criada antes do começo da importação e ainda não guardada (por exemplo, editada no
  // meio de uma importação de várias rodadas e pulada por ela): é antiga, não vai à IA.
  const iniciada: Date | null = loja.iniciada;
  const situacao = (a: Avaliacao) =>
    iniciada && a.data < iniciada ? "antiga" : situacaoDaNova(a);
  let novas = 0;
  try {
    const acesso = await acessoDoEstabelecimento(banco, google, id);
    if (!acesso) return { situacao: "falhou", motivo: "sem-credencial" };
    let pagina: string | undefined;
    do {
      const r = await google.listarAvaliacoes(acesso, {
        local: loja.local,
        desde: desdeDaLeitura(loja.ultima, inicio),
        pagina,
      });
      const dentro = r.avaliacoes.filter((a) => a.data >= limite);
      novas += await gravarAvaliacoes(banco, id, dentro, situacao);
      pagina = r.proximaPagina ?? undefined;
    } while (pagina);
  } catch (erro) {
    if (!(erro instanceof ErroGoogle)) throw erro;
    if (erro.tipo === "credencial-revogada") {
      await marcarDesconectado(banco, id);
      registrar("estabelecimento desconectado", { estabelecimento: id });
      return { situacao: "desconectado" };
    }
    // O que não foi lido volta na próxima rodada: a hora não avança.
    return { situacao: "falhou", motivo: erro.tipo };
  }
  await banco.query(
    "update estabelecimentos set ultima_atualizacao = $2 where id = $1",
    [id, inicio],
  );
  return { situacao: "lido", novas };
}

export type ResumoDaRodada = {
  estabelecimentos: number;
  novas: number;
  falhas: number;
  desconectados: number;
  ocupados: number;
};

/**
 * Uma rodada: todos os conectados, um por vez, a começar por quem foi tentado há mais
 * tempo; uma rodada cortada pelo limite da rota não deixa sempre os mesmos para trás.
 * Falha em um não impede os outros.
 */
export async function rodadaDeRecepcao(
  banco: Banco,
  google: ClienteGoogle,
  agora: () => Date = () => new Date(),
): Promise<ResumoDaRodada> {
  const { rows } = await banco.query(
    `select id from estabelecimentos where situacao = 'conectado'
      order by lendo_ate nulls first, id`,
  );
  const resumo: ResumoDaRodada = {
    estabelecimentos: rows.length,
    novas: 0,
    falhas: 0,
    desconectados: 0,
    ocupados: 0,
  };
  for (const { id } of rows) {
    let r: ResultadoDoEstabelecimento;
    try {
      r = await receberDoEstabelecimento(banco, google, id, agora);
    } catch (erro) {
      r = {
        situacao: "falhou",
        motivo: erro instanceof Error ? erro.name : "desconhecido",
      };
    }
    if (r.situacao === "lido") resumo.novas += r.novas;
    if (r.situacao === "desconectado") resumo.desconectados++;
    if (r.situacao === "ocupado") {
      resumo.ocupados++;
      registrar("estabelecimento ocupado", { estabelecimento: id });
    }
    if (r.situacao === "falhou") resumo.falhas++;
    if (r.situacao === "falhou")
      registrar("recepção falhou", { estabelecimento: id, motivo: r.motivo });
  }
  registrar("rodada de recepção", resumo);
  return resumo;
}
