// Uso de IA do mês (03-02, 03-04): um registro por mês, para a aplicação toda (`uso_ia`).
// O mês é o de São Paulo: a virada acontece à meia-noite do dia 1 no horário de Brasília.
import type { Banco } from "../reviews/gravacao";

const FORMATO_DO_MES = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
});

/** O primeiro dia do mês corrente em São Paulo, como "AAAA-MM-01". */
export function mesDeSaoPaulo(agora: Date): string {
  const partes = FORMATO_DO_MES.formatToParts(agora);
  const ano = partes.find((p) => p.type === "year")!.value;
  const mes = partes.find((p) => p.type === "month")!.value;
  return `${ano}-${mes}-01`;
}

export type Uso = { tokensEntrada: number; tokensSaida: number; custo: number };

export type UsoDoMes = Uso & { chamadas: number; tetoAtingido: boolean };

/**
 * O uso do mês, zerado quando ainda não houve chamada. A soma é feita pelo teto
 * (`teto.ts`): reserva antes da chamada e acerto com o custo real depois.
 */
export async function usoDoMes(banco: Banco, mes: string): Promise<UsoDoMes> {
  const { rows } = await banco.query(
    `select custo::float8 as custo, tokens_entrada::int as "tokensEntrada",
            tokens_saida::int as "tokensSaida", chamadas,
            aviso_teto_em is not null as "tetoAtingido"
       from uso_ia where mes = $1`,
    [mes],
  );
  return (
    rows[0] ?? {
      custo: 0,
      tokensEntrada: 0,
      tokensSaida: 0,
      chamadas: 0,
      tetoAtingido: false,
    }
  );
}
