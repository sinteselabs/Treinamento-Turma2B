// Conexão com o Google em andamento (02-02, D-013). Do clique em "Conectar com o Google"
// até a escolha do perfil, o state (só o hash) e os tokens (cifrados) ficam em
// conexoes_google_pendentes, ligados ao usuário da sessão. O cookie guarda só o id.
import type { ClientBase } from "pg";
import { cifrar, decifrar } from "../data/cifra";
import type { ClienteGoogle, Local, Tokens } from "../google/cliente";
import { ErroGoogle } from "../google/erros";
import { novoState, stateConfere } from "./state";

export type Banco = Pick<ClientBase, "query">;

/** Cookie com o id opaco da conexão pendente. Vale o mesmo que a conexão: 10 minutos. */
export const COOKIE_DA_CONEXAO = "mesa10_conexao_google";
export const COOKIE_OPCOES = {
  httpOnly: true,
  // Navegadores aceitam cookie secure em http://localhost (os testes ponta a ponta).
  secure: true,
  // "lax": o cookie volta na navegação de retorno do Google, vinda de outro site.
  sameSite: "lax",
  path: "/",
  maxAge: 600,
} as const;

/** Endereço de retorno do OAuth, na origem do Mesa10. */
export const ROTA_DE_RETORNO = "/google/retorno";

export type MotivoDaConexao = "state-invalido" | "expirada" | "acesso-falhou";

/**
 * Se o cookie da conexão deve ser apagado depois de um retorno recusado. Só quando a
 * conexão foi de fato consumida ou venceu: um retorno sem state, ou com ele trocado,
 * pode vir de um link de outro site e não deve derrubar a conexão de quem está no meio.
 */
export function apagarCookieDepoisDe(motivo: MotivoDaConexao): boolean {
  return motivo !== "state-invalido";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** O id da conexão amarra os tokens cifrados a ela: não abrem em outra linha. */
function contexto(id: string): string {
  return `conexao-pendente:${id}`;
}

export function idValido(id: string | null | undefined): id is string {
  return !!id && UUID.test(id);
}

/** Apaga as conexões vencidas, usadas ou não. */
export async function limparVencidas(banco: Banco): Promise<void> {
  await banco.query(
    "delete from conexoes_google_pendentes where expira_em <= now()",
  );
}

/** Marca como usada e apaga os tokens. */
export async function marcarUsada(banco: Banco, id: string): Promise<void> {
  await banco.query(
    `update conexoes_google_pendentes
        set usada_em = now(), tokens_cifrados = null
      where id = $1 and usada_em is null`,
    [id],
  );
}

/** Começa a conexão: grava o hash do state e devolve o endereço do consentimento. */
export async function iniciarConexao(
  banco: Banco,
  google: ClienteGoogle,
  p: { usuarioId: string; redirectUri: string },
): Promise<{ pendenteId: string; endereco: string }> {
  await limparVencidas(banco);
  const { state, hash } = novoState();
  const { rows } = await banco.query(
    `insert into conexoes_google_pendentes (usuario_id, state_hash)
     values ($1, $2) returning id`,
    [p.usuarioId, hash],
  );
  return {
    pendenteId: rows[0].id,
    endereco: google.enderecoDeConsentimento({
      state,
      redirectUri: p.redirectUri,
    }),
  };
}

/**
 * Retorno do Google: confere o state contra a conexão do usuário da sessão, troca o
 * código e guarda os tokens cifrados. Cada conexão aceita um único retorno.
 */
export async function concluirConexao(
  banco: Banco,
  google: ClienteGoogle,
  p: {
    usuarioId: string;
    pendenteId: string | null | undefined;
    state: string | null;
    codigo: string | null;
    erro: string | null;
    redirectUri: string;
  },
): Promise<{ ok: true } | { ok: false; motivo: MotivoDaConexao }> {
  const falha = (motivo: MotivoDaConexao) => ({ ok: false as const, motivo });
  if (!idValido(p.pendenteId)) return falha("state-invalido");
  const id = p.pendenteId;
  const { rows } = await banco.query(
    `select state_hash, expira_em <= now() as vencida
       from conexoes_google_pendentes
      where id = $1 and usuario_id = $2 and usada_em is null
        and tokens_cifrados is null`,
    [id, p.usuarioId],
  );
  if (!rows[0] || !stateConfere(p.state, rows[0].state_hash))
    return falha("state-invalido");
  if (rows[0].vencida) return falha("expirada");

  // O dono negou o acesso no Google, ou o Google não mandou o código.
  if (p.erro || !p.codigo) {
    await marcarUsada(banco, id);
    return falha("acesso-falhou");
  }
  let tokens: Tokens;
  try {
    tokens = await google.trocarCodigo({
      codigo: p.codigo,
      redirectUri: p.redirectUri,
    });
  } catch (erro) {
    if (!(erro instanceof ErroGoogle)) throw erro;
    await marcarUsada(banco, id);
    return falha("acesso-falhou");
  }
  const { rowCount } = await banco.query(
    `update conexoes_google_pendentes set tokens_cifrados = $2
      where id = $1 and usada_em is null and tokens_cifrados is null
        and expira_em > now()`,
    [id, cifrar(JSON.stringify(tokens), contexto(id))],
  );
  return rowCount === 1 ? { ok: true } : falha("state-invalido");
}

/** Os tokens de uma conexão do usuário já autorizada, válida e não usada; senão null. */
export async function tokensDaConexao(
  banco: Banco,
  p: { usuarioId: string; pendenteId: string | null | undefined },
  opcoes: { travar?: boolean } = {},
): Promise<Tokens | null> {
  if (!idValido(p.pendenteId)) return null;
  const { rows } = await banco.query(
    `select tokens_cifrados from conexoes_google_pendentes
      where id = $1 and usuario_id = $2 and usada_em is null
        and tokens_cifrados is not null and expira_em > now()
     ${opcoes.travar ? "for update" : ""}`,
    [p.pendenteId, p.usuarioId],
  );
  if (!rows[0]) return null;
  const t = JSON.parse(
    decifrar(rows[0].tokens_cifrados, contexto(p.pendenteId)),
  );
  return {
    acesso: t.acesso,
    renovacao: t.renovacao,
    expiraEm: new Date(t.expiraEm),
    usuarioGoogle: typeof t.usuarioGoogle === "string" ? t.usuarioGoogle : null,
  };
}

export type PerfisDaConexao =
  | { situacao: "sem-conexao" }
  | { situacao: "acesso-falhou" }
  | { situacao: "sem-perfil" }
  | { situacao: "perfis"; perfis: Local[] };

/** Os perfis da conta do Google conectada, para o dono escolher qual registrar. */
export async function perfisDaConexao(
  banco: Banco,
  google: ClienteGoogle,
  p: { usuarioId: string; pendenteId: string | null | undefined },
): Promise<PerfisDaConexao> {
  const tokens = await tokensDaConexao(banco, p);
  if (!tokens || !idValido(p.pendenteId)) return { situacao: "sem-conexao" };
  let perfis: Local[];
  try {
    perfis = await google.listarLocais(tokens.acesso);
  } catch (erro) {
    if (!(erro instanceof ErroGoogle)) throw erro;
    await marcarUsada(banco, p.pendenteId);
    return { situacao: "acesso-falhou" };
  }
  if (perfis.length === 0) {
    // Nada a registrar: os tokens não ficam guardados.
    await marcarUsada(banco, p.pendenteId);
    return { situacao: "sem-perfil" };
  }
  return { situacao: "perfis", perfis };
}
