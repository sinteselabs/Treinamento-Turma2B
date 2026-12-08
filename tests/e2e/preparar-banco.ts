// Antes dos testes de ponta a ponta: aplica as migrações no banco local que o servidor usa.
import pg from "pg";
import { exigirBancoLocal } from "../../db/local.mjs";
import { migrar } from "../../db/migrate.mjs";
import { urlDoBancoDeTeste } from "./banco";

export default async function prepararBanco() {
  const url = urlDoBancoDeTeste();
  exigirBancoLocal(url);
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await migrar(client);
  } finally {
    await client.end();
  }
}
