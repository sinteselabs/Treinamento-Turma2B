import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrar } from "../../db/migrate.mjs";

// Lê o .env.local como o db:migrate faz, para os dois usarem o mesmo banco.
try {
  process.loadEnvFile(".env.local");
} catch {
  // sem .env.local: vale o ambiente ou o padrão abaixo
}

const url =
  process.env.DATABASE_URL ??
  "postgresql://mesa10:mesa10_local@127.0.0.1:15432/mesa10";

// O teste cria tabelas e aplica migrações: nunca rode contra um banco que não seja local.
const host = new URL(url).hostname;
if (!["127.0.0.1", "localhost", "::1", "[::1]"].includes(host)) {
  throw new Error(
    `O teste de integração só roda em banco local (host recebido: ${host}).`,
  );
}

describe("banco local", () => {
  const client = new pg.Client({ connectionString: url });

  beforeAll(async () => {
    await client.connect();
  });

  afterAll(async () => {
    await client.end();
  });

  it("conecta e responde a uma consulta", async () => {
    const { rows } = await client.query("select 1 as ok");
    expect(rows[0].ok).toBe(1);
  });

  it("aplica a migração vazia e não a repete", async () => {
    await migrar(client);
    expect(await migrar(client)).toEqual([]);
    const { rows } = await client.query(
      "select nome from schema_migrations order by nome",
    );
    expect(rows.map((r) => r.nome)).toContain("0001_migracao_vazia.sql");
  });
});
