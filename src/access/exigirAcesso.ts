// Única função de autorização: toda rota que lê ou grava dados de um estabelecimento passa aqui.
import type { ClientBase } from "pg";
import type { Papel } from "./papel";

// Reexportado para quem já importa daqui.
export type { Papel };

export class AcessoNegado extends Error {
  constructor() {
    super("Acesso negado.");
    this.name = "AcessoNegado";
  }
}

/**
 * @param papelExigido "root" para o que é só do dono; "convidado" para ler métricas.
 */
export function permite(
  papel: string | undefined,
  papelExigido: Papel,
): boolean {
  if (papel === "root") return true;
  return papel === "convidado" && papelExigido === "convidado";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Devolve o papel do usuário no estabelecimento ou lança AcessoNegado. */
export async function exigirAcesso(
  banco: Pick<ClientBase, "query">,
  usuarioId: string,
  estabelecimentoId: string,
  papelExigido: Papel,
): Promise<Papel> {
  // Identificador malformado é tratado como falta de acesso, sem chegar ao banco.
  if (!UUID.test(usuarioId) || !UUID.test(estabelecimentoId))
    throw new AcessoNegado();
  const { rows } = await banco.query(
    "select papel from acessos where usuario_id = $1 and estabelecimento_id = $2",
    [usuarioId, estabelecimentoId],
  );
  const papel: string | undefined = rows[0]?.papel;
  if (!permite(papel, papelExigido)) throw new AcessoNegado();
  return papel as Papel;
}
