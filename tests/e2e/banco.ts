// Acesso ao banco local nos testes de ponta a ponta (só banco local).
import pg from "pg";
import { exigirBancoLocal } from "../../db/local.mjs";

export function urlDoBancoDeTeste(): string {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // sem .env.local: vale o ambiente ou o padrão abaixo
  }
  return (
    process.env.DATABASE_URL ??
    "postgresql://mesa10:mesa10_local@127.0.0.1:15432/mesa10"
  );
}

/** Roda uma consulta no banco local e fecha a conexão. */
export async function consultar<T extends pg.QueryResultRow>(
  sql: string,
  valores: unknown[] = [],
): Promise<T[]> {
  const url = urlDoBancoDeTeste();
  exigirBancoLocal(url);
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    return (await client.query<T>(sql, valores)).rows;
  } finally {
    await client.end();
  }
}
