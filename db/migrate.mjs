// Aplica as migrações SQL de db/migrations/ em ordem de nome, uma vez cada.
// Os arquivos são SQL puro, então servem também ao Supabase (supabase/migrations).
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import pg from "pg";

// Chave arbitrária da trava de aconselhamento usada durante a migração.
const CHAVE_TRAVA = 727274;

const pastaPadrao = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "migrations",
);

/**
 * Aplica as migrações pendentes, cada uma em uma transação.
 * @param {import("pg").Client} client conexão já aberta
 * @param {string} [pasta] pasta com os arquivos .sql
 * @returns {Promise<string[]>} nomes aplicados nesta chamada
 */
export async function migrar(client, pasta = pastaPadrao) {
  // Uma execução por vez: evita que duas migrações simultâneas apliquem o mesmo arquivo.
  await client.query("select pg_advisory_lock($1)", [CHAVE_TRAVA]);
  try {
    return await aplicarPendentes(client, pasta);
  } finally {
    await client.query("select pg_advisory_unlock($1)", [CHAVE_TRAVA]);
  }
}

async function aplicarPendentes(client, pasta) {
  await client.query(
    `create table if not exists schema_migrations (
       nome text primary key,
       aplicada_em timestamptz not null default now()
     )`,
  );
  const feitas = new Set(
    (await client.query("select nome from schema_migrations")).rows.map(
      (linha) => linha.nome,
    ),
  );
  const arquivos = (await readdir(pasta)).filter((a) => a.endsWith(".sql"));
  const aplicadas = [];
  for (const nome of arquivos.sort()) {
    if (feitas.has(nome)) continue;
    const sql = await readFile(path.join(pasta, nome), "utf8");
    try {
      await client.query("begin");
      await client.query(sql);
      await client.query("insert into schema_migrations (nome) values ($1)", [
        nome,
      ]);
      await client.query("commit");
    } catch (erro) {
      // O rollback pode falhar (conexão caída); isso não pode esconder o erro original.
      await client.query("rollback").catch(() => {});
      throw new Error(`Falha na migração ${nome}: ${erro.message}`, {
        cause: erro,
      });
    }
    aplicadas.push(nome);
  }
  return aplicadas;
}

if (
  process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("Defina DATABASE_URL (veja .env.example).");
    process.exit(1);
  }
  const client = new pg.Client({ connectionString: url });
  try {
    await client.connect();
    const aplicadas = await migrar(client);
    console.log(
      aplicadas.length
        ? `Migrações aplicadas: ${aplicadas.join(", ")}`
        : "Nenhuma migração pendente.",
    );
  } catch (erro) {
    console.error(erro.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}
