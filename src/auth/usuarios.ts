// Consultas de usuário usadas pela autenticação. usuarios.id é o id do provedor (D-009).
import type { ClientBase } from "pg";
import type { Papel } from "../access/exigirAcesso";

export type Banco = Pick<ClientBase, "query">;
export type UsuarioDoSistema = { id: string; nome: string; email: string };
export type EstabelecimentoDoUsuario = {
  id: string;
  nome: string;
  papel: Papel;
  /** Desconectado quando o Google recusou a credencial (02-04). */
  situacao: "conectado" | "desconectado";
};

export async function buscarUsuarioPorEmail(
  banco: Banco,
  email: string,
): Promise<UsuarioDoSistema | null> {
  const { rows } = await banco.query(
    "select id, nome, email from usuarios where lower(email) = lower($1)",
    [email],
  );
  return rows[0] ?? null;
}

export async function buscarUsuarioPorId(
  banco: Banco,
  id: string,
): Promise<UsuarioDoSistema | null> {
  const { rows } = await banco.query(
    "select id, nome, email from usuarios where id = $1",
    [id],
  );
  return rows[0] ?? null;
}

/**
 * Cria o usuário; se já existe (outra confirmação simultânea gravou antes, ou o e-mail já
 * tem conta), não faz nada. Devolve true só quando gravou.
 */
export async function criarUsuario(
  banco: Banco,
  usuario: UsuarioDoSistema,
): Promise<boolean> {
  const { rowCount } = await banco.query(
    "insert into usuarios (id, nome, email) values ($1, $2, $3) on conflict do nothing",
    [usuario.id, usuario.nome, usuario.email],
  );
  return rowCount === 1;
}

/** Os estabelecimentos que o usuário pode abrir, com o papel em cada um, por nome. */
export async function estabelecimentosDoUsuario(
  banco: Banco,
  usuarioId: string,
): Promise<EstabelecimentoDoUsuario[]> {
  const { rows } = await banco.query(
    `select e.id, e.nome, a.papel, e.situacao
       from acessos a join estabelecimentos e on e.id = a.estabelecimento_id
      where a.usuario_id = $1
      order by e.nome, e.id`,
    [usuarioId],
  );
  return rows;
}
