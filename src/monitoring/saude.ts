// Verificação de saúde para o monitor de disponibilidade externo (05-03b, Q-04). Só um
// "select 1" no banco, com tempo limite curto: um banco lento conta como fora do ar.

/** Tempo máximo da consulta; o monitor externo costuma desistir em 30 s. */
export const LIMITE_DA_SAUDE_MS = 2000;

type Consulta = { query: (sql: string) => Promise<unknown> };

/** true quando o banco respondeu ao "select 1" dentro do limite; nunca rejeita. */
export async function bancoResponde(
  abrir: () => Consulta,
  limiteMs: number = LIMITE_DA_SAUDE_MS,
): Promise<boolean> {
  let relogio: ReturnType<typeof setTimeout> | undefined;
  const esgotado = new Promise<false>((resolver) => {
    relogio = setTimeout(() => resolver(false), limiteMs);
  });
  const consulta = (async () => {
    await abrir().query("select 1");
    return true as const;
  })().catch(() => false as const);
  try {
    return await Promise.race([consulta, esgotado]);
  } finally {
    clearTimeout(relogio);
  }
}
