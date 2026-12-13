// Métricas de um estabelecimento num período (04-01, FR-07). São calculadas na hora, nada é
// guardado (docs/data-model.md). Entram todas as avaliações guardadas, antigas ou não.
import type { ClientBase } from "pg";
import { exigirAcesso } from "../access/exigirAcesso";
import { FUSO, type Periodo } from "./periodo";

export type Estrelas = 1 | 2 | 3 | 4 | 5;

export type Metricas = {
  periodo: Periodo;
  total: number;
  porEstrela: Record<Estrelas, number>;
  respondidas: number;
  /** Sem arredondamento: quem mostra decide as casas. */
  mediaPorDia: number;
  mediaPorMes: number;
};

export type ContagemPorEstrela = {
  estrelas: Estrelas;
  total: number;
  respondidas: number;
};

/**
 * Quantos meses do calendário o período cobre: cada mês vale a fração dos seus dias que
 * está no período. Um mês fechado vale exatamente 1.
 */
export function mesesNoPeriodo({ de, ate }: Periodo): number {
  const [anoDe, mesDe, diaDe] = de.split("-").map(Number);
  const [anoAte, mesAte, diaAte] = ate.split("-").map(Number);
  const ultimo = (anoAte - anoDe) * 12 + (mesAte - mesDe);
  let meses = 0;
  for (let i = 0; i <= ultimo; i++) {
    const noMes = new Date(Date.UTC(anoDe, mesDe + i, 0)).getUTCDate();
    const primeiro = i === 0 ? diaDe : 1;
    meses += ((i === ultimo ? diaAte : noMes) - primeiro + 1) / noMes;
  }
  return meses;
}

/** Monta as métricas a partir das contagens; sem avaliações, tudo é zero. */
export function resumir(
  periodo: Periodo,
  contagens: ContagemPorEstrela[],
): Metricas {
  const porEstrela = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let total = 0;
  let respondidas = 0;
  for (const c of contagens) {
    porEstrela[c.estrelas] += c.total;
    total += c.total;
    respondidas += c.respondidas;
  }
  // Um período tem pelo menos um dia: os divisores nunca são zero.
  return {
    periodo,
    total,
    porEstrela,
    respondidas,
    mediaPorDia: total / periodo.dias,
    mediaPorMes: total / mesesNoPeriodo(periodo),
  };
}

/**
 * As métricas do estabelecimento, para o root ou o convidado. Lança AcessoNegado para os
 * demais. Respondida é a que tem resposta publicada, da IA ou do dono (ponto 18, mantido por Ivin em 2026-12-13).
 * O período vem de `periodoFixo` ou `periodoPersonalizado`, que aplicam o limite.
 */
export async function calcularMetricas(
  banco: Pick<ClientBase, "query">,
  usuarioId: string,
  estabelecimentoId: string,
  periodo: Periodo,
): Promise<Metricas> {
  await exigirAcesso(banco, usuarioId, estabelecimentoId, "convidado");
  // Do começo do primeiro dia ao começo do dia seguinte ao último, no fuso de São Paulo.
  const { rows } = await banco.query(
    `select estrelas, count(*)::int as total,
            count(*) filter (where situacao = 'respondida' or respondida_pelo_dono)::int
              as respondidas
       from avaliacoes
      where estabelecimento_id = $1
        and data >= ($2::date)::timestamp at time zone $4
        and data < ($3::date + 1)::timestamp at time zone $4
      group by estrelas`,
    [estabelecimentoId, periodo.de, periodo.ate, FUSO],
  );
  return resumir(periodo, rows);
}
