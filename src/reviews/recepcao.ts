// Recepção periódica de avaliações (02-04). Cada rodada lê, em todos os estabelecimentos
// conectados, as avaliações novas ou alteradas desde a última atualização e as grava como
// "pendentes" (fila da IA, 03-02) ou "respondidas", se o dono já respondeu no Google.
// Uma trava por estabelecimento impede que duas rodadas leiam o mesmo ao mesmo tempo.
import type { ClienteGoogle } from "../google/cliente";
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
  | { situacao: "importacao"; ok: boolean }
  | { situacao: "ocupado" }
  | { situacao: "desconectado" }
  | { situacao: "falhou"; motivo: string };

/** Trava de aconselhamento da sessão, uma por estabelecimento. */
const CHAVE = "hashtextextended('mesa10:recepcao:' || $1, 0)";

/** Lê e grava as avaliações novas de um estabelecimento, se ninguém já estiver lendo. */
export async function receberDoEstabelecimento(
  banco: Banco,
  google: ClienteGoogle,
  estabelecimentoId: string,
  agora: () => Date = () => new Date(),
): Promise<ResultadoDoEstabelecimento> {
  const { rows } = await banco.query(
    `select pg_try_advisory_lock(${CHAVE}) as travou`,
    [estabelecimentoId],
  );
  if (!rows[0].travou) return { situacao: "ocupado" };
  try {
    return await ler(banco, google, estabelecimentoId, agora);
  } finally {
    await banco.query(`select pg_advisory_unlock(${CHAVE})`, [
      estabelecimentoId,
    ]);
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
            importacao_concluida_em as importada
       from estabelecimentos where id = $1`,
    [id],
  );
  const loja = rows[0];
  if (!loja || loja.situacao !== "conectado")
    return { situacao: "desconectado" };
  // A importação inicial não terminou: continua por ela (02-03).
  if (!loja.importada) {
    const r = await importarAvaliacoesIniciais(banco, google, id, agora);
    return { situacao: "importacao", ok: r.ok };
  }

  // A hora é a do começo da leitura: o que chegar durante ela entra na próxima.
  const inicio = agora();
  const limite = limiteDeGuarda(inicio);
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
      novas += await gravarAvaliacoes(banco, id, dentro, situacaoDaNova);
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

/** Uma rodada: todos os conectados, um por vez. Falha em um não impede os outros. */
export async function rodadaDeRecepcao(
  banco: Banco,
  google: ClienteGoogle,
  agora: () => Date = () => new Date(),
): Promise<ResumoDaRodada> {
  const { rows } = await banco.query(
    `select id from estabelecimentos where situacao = 'conectado'
      order by ultima_atualizacao nulls first, id`,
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
    if (r.situacao === "ocupado") resumo.ocupados++;
    if (r.situacao === "falhou" || (r.situacao === "importacao" && !r.ok))
      resumo.falhas++;
    if (r.situacao === "falhou")
      registrar("recepção falhou", { estabelecimento: id, motivo: r.motivo });
  }
  registrar("rodada de recepção", resumo);
  return resumo;
}
