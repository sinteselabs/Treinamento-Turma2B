// Única porta de entrada e saída da credencial do Google no banco.
import type { ClientBase } from "pg";
import { cifrar, decifrar } from "./cifra";

type Banco = Pick<ClientBase, "query">;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Recusa o id malformado antes do banco (que responderia 22P02) e o normaliza. */
function idDoEstabelecimento(estabelecimentoId: string): string {
  if (!UUID.test(estabelecimentoId)) {
    throw new Error("Identificador de estabelecimento inválido.");
  }
  return estabelecimentoId.toLowerCase();
}

export async function guardarCredencial(
  banco: Banco,
  estabelecimentoId: string,
  segredo: string,
) {
  const id = idDoEstabelecimento(estabelecimentoId);
  if (!segredo.trim()) {
    throw new Error("A credencial do Google não pode ser vazia.");
  }
  await banco.query(
    `insert into credenciais_google (estabelecimento_id, segredo_cifrado)
     values ($1, $2)
     on conflict (estabelecimento_id)
     do update set segredo_cifrado = excluded.segredo_cifrado, atualizada_em = now()`,
    [id, cifrar(segredo, id)],
  );
}

/** Só para o cliente do Google, no servidor. Nunca devolva o resultado a uma tela ou log. */
export async function lerCredencial(banco: Banco, estabelecimentoId: string) {
  const id = idDoEstabelecimento(estabelecimentoId);
  const { rows } = await banco.query(
    "select segredo_cifrado from credenciais_google where estabelecimento_id = $1",
    [id],
  );
  return rows[0] ? decifrar(rows[0].segredo_cifrado, id) : null;
}
