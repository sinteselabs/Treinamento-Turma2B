// Períodos do painel (04-01, FR-09 e FR-10). Um período são dois dias do calendário de São
// Paulo, no formato AAAA-MM-DD, os dois incluídos. Quem converte o dia em instante é o
// banco, na consulta (metricas.ts).

export const FUSO = "America/Sao_Paulo";

/** As métricas cobrem no máximo 90 dias (FR-10). */
export const DIAS_MAXIMOS = 90;

export const RECORTES = [
  "este-mes",
  "mes-passado",
  "dois-meses-atras",
  "total",
] as const;

export type Recorte = (typeof RECORTES)[number];

export type Periodo = {
  de: string;
  ate: string;
  /** Quantos dias o período tem, contando o primeiro e o último. */
  dias: number;
};

export type MotivoDaRecusa =
  "data-invalida" | "inicio-depois-do-fim" | "maior-que-90-dias";

const MENSAGENS: Record<MotivoDaRecusa, string> = {
  "data-invalida": "Informe uma data inicial e uma data final válidas.",
  "inicio-depois-do-fim": "A data inicial não pode ser depois da data final.",
  "maior-que-90-dias": `O período não pode passar de ${DIAS_MAXIMOS} dias.`,
};

export type PeriodoPersonalizado =
  | { ok: true; periodo: Periodo }
  | { ok: false; motivo: MotivoDaRecusa; mensagem: string };

const UM_DIA = 24 * 60 * 60 * 1000;
const FORMATO_DO_DIA = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSO,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** O dia do calendário de São Paulo em que o instante cai. */
export function diaEmSaoPaulo(instante: Date): string {
  return FORMATO_DO_DIA.format(instante);
}

// As contas com dias são feitas em UTC, onde todo dia tem 24 horas.
const escrever = (utc: number) => new Date(utc).toISOString().slice(0, 10);

/** O número do dia desde 1970, ou NaN se o texto não é um dia que existe. */
function numeroDoDia(dia: string): number {
  // Só 1900 a 2099: o PostgreSQL não tem o ano 0000, e a média recua dias do começo.
  if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(dia)) return NaN;
  const utc = Date.parse(`${dia}T00:00:00Z`);
  // "2026-02-30" é lido como março: só vale o que volta igual.
  return !Number.isNaN(utc) && escrever(utc) === dia ? utc / UM_DIA : NaN;
}

function periodo(de: string, ate: string): Periodo {
  return { de, ate, dias: numeroDoDia(ate) - numeroDoDia(de) + 1 };
}

export function ehRecorte(valor: string): valor is Recorte {
  return (RECORTES as readonly string[]).includes(valor);
}

/** O período de um recorte fixo, visto do instante `agora`. */
export function periodoFixo(
  recorte: Recorte,
  agora: Date = new Date(),
): Periodo {
  const hoje = diaEmSaoPaulo(agora);
  if (recorte === "total")
    return periodo(
      escrever((numeroDoDia(hoje) - (DIAS_MAXIMOS - 1)) * UM_DIA),
      hoje,
    );
  const [ano, mes] = hoje.split("-").map(Number);
  const atras = { "este-mes": 0, "mes-passado": 1, "dois-meses-atras": 2 };
  // Mês negativo volta de ano; o dia 0 do mês seguinte é o último dia do mês.
  const indice = mes - 1 - atras[recorte];
  const de = escrever(Date.UTC(ano, indice, 1));
  if (recorte === "este-mes") return periodo(de, hoje);
  return periodo(de, escrever(Date.UTC(ano, indice + 1, 0)));
}

/** O recorte personalizado: recusado com o motivo quando não vale (FR-10). */
export function periodoPersonalizado(
  de: string,
  ate: string,
): PeriodoPersonalizado {
  const recusar = (motivo: MotivoDaRecusa): PeriodoPersonalizado => ({
    ok: false,
    motivo,
    mensagem: MENSAGENS[motivo],
  });
  const inicio = numeroDoDia(de);
  const fim = numeroDoDia(ate);
  if (Number.isNaN(inicio) || Number.isNaN(fim))
    return recusar("data-invalida");
  if (inicio > fim) return recusar("inicio-depois-do-fim");
  if (fim - inicio + 1 > DIAS_MAXIMOS) return recusar("maior-que-90-dias");
  return { ok: true, periodo: periodo(de, ate) };
}
