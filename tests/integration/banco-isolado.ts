import { randomUUID } from "node:crypto";
import pg from "pg";
import { migrar } from "../../db/migrate.mjs";
import { exigirBancoLocal } from "../../db/local.mjs";

try {
  process.loadEnvFile(".env.local");
} catch {
  // sem .env.local: vale o ambiente ou o padrão abaixo
}

const url =
  process.env.DATABASE_URL ??
  "postgresql://mesa10:mesa10_local@127.0.0.1:15432/mesa10";

/** Cria um esquema temporário, migrado do zero, para um arquivo de teste. */
export async function abrirBancoIsolado() {
  exigirBancoLocal(url);
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  const esquema = `teste_${randomUUID().replaceAll("-", "")}`;
  await client.query(`create schema ${esquema}`);
  await client.query(`set search_path to ${esquema}`);
  await migrar(client);
  return {
    client,
    async fechar() {
      await client.query(`drop schema ${esquema} cascade`);
      await client.end();
    },
  };
}
