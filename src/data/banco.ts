// Conexão da aplicação com o PostgreSQL (DATABASE_URL). Um pool por processo.
import pg from "pg";

type Global = { __mesa10Pool?: pg.Pool };

export function banco(): pg.Pool {
  const g = globalThis as Global;
  if (!g.__mesa10Pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("Defina DATABASE_URL (veja .env.example).");
    }
    g.__mesa10Pool = new pg.Pool({ connectionString, max: 5 });
  }
  return g.__mesa10Pool;
}
