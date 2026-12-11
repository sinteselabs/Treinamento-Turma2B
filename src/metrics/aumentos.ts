// Períodos de aumento drástico (04-02, FR-08). São calculados na hora sobre a contagem de
// avaliações por dia do calendário de São Paulo; nada é guardado.
import type { ClientBase } from "pg";
import { exigirAcesso } from "../access/exigirAcesso";
import type { Estrelas } from "./metricas";
import { FUSO, periodoFixo, type Periodo } from "./periodo";

/**
 * A regra de "aumento drástico" (ponto 17, ainda sem resposta do cliente: é a proposta da
 * spec 04-02). Para trocar a regra, basta mudar os valores daqui.
 */
export const REGRA_DE_AUMENTO = {
  positivas: [4, 5] as readonly Estrelas[],
  negativas: [1, 2] as readonly Estrelas[],
  /** Quantos dias anteriores formam a média de comparação. */
  diasDaMedia: 7,
  /** O dia precisa ter pelo menos este múltiplo da média... */
  fator: 2,
  /** ...e pelo menos esta quantidade de avaliações do tipo. */
  minimoNoDia: 3,
};

export type TipoDeAumento = "positivas" | "negativas";

export type ContagemDiaria = {
  /** Dia de São Paulo, AAAA-MM-DD. */
  dia: string;
  estrelas: Estrelas;
  total: number;
};

export type Aumento = {
  tipo: TipoDeAumento;
  /** Primeiro e último dia do trecho, os dois incluídos. */
  de: string;
  ate: string;
  /**
   * Quantas avaliações a mais vieram no trecho, comparado com a média dos dias anteriores
   * ao começo dele. Arredondado para inteiro.
   */
  aMais: number;
};

const UM_DIA = 24 * 60 * 60 * 1000;

/** O dia que fica `n` dias depois (ou antes, se negativo). */
export function somarDias(dia: string, n: number): string {
  return new Date(Date.parse(`${dia}T00:00:00Z`) + n * UM_DIA)
    .toISOString()
    .slice(0, 10);
}

function aumentosDoTipo(
  tipo: TipoDeAumento,
  periodo: Periodo,
  contagens: ContagemDiaria[],
  inicioDosDados: string,
): Aumento[] {
  const { diasDaMedia, fator, minimoNoDia } = REGRA_DE_AUMENTO;
  const porDia = new Map<string, number>();
  for (const c of contagens)
    if (REGRA_DE_AUMENTO[tipo].includes(c.estrelas))
      porDia.set(c.dia, (porDia.get(c.dia) ?? 0) + c.total);
  const noDia = (dia: string) => porDia.get(dia) ?? 0;

  // Só é avaliado o dia que tem todos os dias anteriores da média dentro dos dados.
  const comMedia = somarDias(inicioDosDados, diasDaMedia);
  const primeiro = periodo.de > comMedia ? periodo.de : comMedia;

  const aumentos: Aumento[] = [];
  let trecho: { de: string; ate: string; media: number; aMais: number } | null =
    null;
  const fechar = () => {
    if (trecho)
      aumentos.push({
        tipo,
        de: trecho.de,
        ate: trecho.ate,
        aMais: Math.round(trecho.aMais),
      });
    trecho = null;
  };
  for (let dia = primeiro; dia <= periodo.ate; dia = somarDias(dia, 1)) {
    let soma = 0;
    for (let i = 1; i <= diasDaMedia; i++) soma += noDia(somarDias(dia, -i));
    const total = noDia(dia);
    // Multiplicado em vez de dividido, para o limite exato não sofrer arredondamento.
    if (total >= minimoNoDia && total * diasDaMedia >= fator * soma) {
      trecho ??= { de: dia, ate: dia, media: soma / diasDaMedia, aMais: 0 };
      trecho.ate = dia;
      trecho.aMais += total - trecho.media;
    } else fechar();
  }
  fechar();
  return aumentos;
}

/**
 * Os trechos de aumento dentro do período, em ordem de data, positivas e negativas em
 * separado. `inicioDosDados` é o primeiro dia com avaliações guardadas por completo: antes
 * dele não há como saber a média, e um dia vazio não conta como dia sem avaliações.
 * `contagens` deve incluir os dias anteriores ao período usados na média.
 */
export function encontrarAumentos(
  periodo: Periodo,
  contagens: ContagemDiaria[],
  inicioDosDados: string,
): Aumento[] {
  return (["positivas", "negativas"] as const)
    .flatMap((tipo) => aumentosDoTipo(tipo, periodo, contagens, inicioDosDados))
    .sort((a, b) => a.de.localeCompare(b.de));
}

/** O primeiro dia que a regra consegue avaliar: antes dele falta a média anterior. */
export function primeiroDiaAvaliado(agora: Date = new Date()): string {
  const inicio = periodoFixo("total", agora).de;
  return somarDias(inicio, REGRA_DE_AUMENTO.diasDaMedia);
}

/**
 * Os aumentos do estabelecimento no período, para o root ou o convidado. Lança
 * AcessoNegado para os demais. Os dados começam no primeiro dia do recorte "total": as
 * avaliações com mais de 90 dias não são importadas nem guardadas (D-005).
 */
export async function calcularAumentos(
  banco: Pick<ClientBase, "query">,
  usuarioId: string,
  estabelecimentoId: string,
  periodo: Periodo,
  agora: Date = new Date(),
): Promise<Aumento[]> {
  await exigirAcesso(banco, usuarioId, estabelecimentoId, "convidado");
  // Traz também os dias anteriores ao período que entram na média dos primeiros dias.
  const { rows } = await banco.query(
    `select to_char(data at time zone $4, 'YYYY-MM-DD') as dia, estrelas,
            count(*)::int as total
       from avaliacoes
      where estabelecimento_id = $1
        and data >= ($2::date)::timestamp at time zone $4
        and data < ($3::date + 1)::timestamp at time zone $4
      group by 1, 2`,
    [
      estabelecimentoId,
      somarDias(periodo.de, -REGRA_DE_AUMENTO.diasDaMedia),
      periodo.ate,
      FUSO,
    ],
  );
  return encontrarAumentos(periodo, rows, periodoFixo("total", agora).de);
}
