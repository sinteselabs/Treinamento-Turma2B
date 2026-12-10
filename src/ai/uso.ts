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

/** Soma uma chamada ao uso do mês, num único comando (várias rodadas podem somar juntas). */
export async function somarUso(banco: Banco, mes: string, uso: Uso) {
  await banco.query(
    `insert into uso_ia as u (mes, custo, tokens_entrada, tokens_saida, chamadas)
     values ($1, $2, $3, $4, 1)
     on conflict (mes) do update
       set custo = u.custo + excluded.custo,
           tokens_entrada = u.tokens_entrada + excluded.tokens_entrada,
           tokens_saida = u.tokens_saida + excluded.tokens_saida,
           chamadas = u.chamadas + 1`,
    [mes, uso.custo, uso.tokensEntrada, uso.tokensSaida],
  );
}

/** O uso do mês, zerado quando ainda não houve chamada. */
export async function usoDoMes(banco: Banco, mes: string) {
  const { rows } = await banco.query(
    `select custo::float8 as custo, tokens_entrada::int as "tokensEntrada",
            tokens_saida::int as "tokensSaida", chamadas
       from uso_ia where mes = $1`,
    [mes],
  );
  return (
    (rows[0] as (Uso & { chamadas: number }) | undefined) ?? {
      custo: 0,
      tokensEntrada: 0,
      tokensSaida: 0,
      chamadas: 0,
    }
  );
}
