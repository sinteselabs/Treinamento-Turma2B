// Registro do estabelecimento (02-02): estabelecimento, credencial cifrada e acesso root
// numa única transação (D-008), a partir de uma conexão com o Google já autorizada.
// O mesmo caminho reconecta um estabelecimento desconectado do dono (#12).
import { guardarCredencial } from "../data/credenciais";
import type { ClienteGoogle, Local, Tokens } from "../google/cliente";
import { ErroGoogle } from "../google/erros";
import { marcarUsada, tokensDaConexao, type Banco } from "./conexao";
import { escolherAcao, type EstabelecimentoExistente } from "./escolha";
import { alvoDaReconexao, reconectarNaTransacao } from "./reconexao";

export type MotivoDoRegistro =
  | "expirada"
  | "acesso-falhou"
  | "perfil-desconhecido"
  | "perfil-de-outra-conta"
  | "perfil-diferente"
  | "reconexao-negada";

export type ResultadoDoRegistro =
  | { ok: true; estabelecimentoId: string; novo: boolean }
  | { ok: false; motivo: MotivoDoRegistro };

type Pedido = {
  usuarioId: string;
  pendenteId: string;
  perfil: string;
  /** Id do estabelecimento a reconectar (#12), quando o dono pediu a reconexão. */
  reconectar?: string | null;
};

const falha = (motivo: MotivoDoRegistro): ResultadoDoRegistro => ({
  ok: false,
  motivo,
});
const sucesso = (id: string, novo: boolean): ResultadoDoRegistro => ({
  ok: true,
  estabelecimentoId: id,
  novo,
});

async function buscarExistente(
  banco: Banco,
  perfil: string,
): Promise<EstabelecimentoExistente | null> {
  const { rows } = await banco.query(
    `select e.id, e.situacao,
            (select a.usuario_id from acessos a
              where a.estabelecimento_id = e.id and a.papel = 'root') as "rootId"
       from estabelecimentos e where e.perfil_google = $1`,
    [perfil],
  );
  return rows[0] ?? null;
}

/** Sem conexão usável: só vale se o perfil já é do dono (o primeiro de um envio duplo). */
async function semConexao(banco: Banco, p: Pedido) {
  const existente = await buscarExistente(banco, p.perfil);
  return existente &&
    escolherAcao(existente, p.usuarioId, p.reconectar) === "ja-registrado"
    ? sucesso(existente.id, false)
    : falha("expirada");
}

/**
 * Registra o perfil escolhido. `banco` é uma conexão só (não um pool): a transação
 * corre nela. Enviar duas vezes cria um só estabelecimento.
 */
export async function registrarEstabelecimento(
  banco: Banco,
  google: ClienteGoogle,
  p: Pedido,
): Promise<ResultadoDoRegistro> {
  // Só o root reconecta; o convidado é recusado antes de qualquer chamada ao Google.
  if (p.reconectar) {
    const alvo = await alvoDaReconexao(banco, p.usuarioId, p.reconectar);
    if (alvo.situacao === "negado") return falha("reconexao-negada");
  }
  const tokens = await tokensDaConexao(banco, p);
  if (!tokens) return semConexao(banco, p);
  // Sem token de renovação não há credencial a guardar: o acesso ao Google falhou.
  if (!tokens.renovacao?.trim()) {
    await marcarUsada(banco, p.pendenteId);
    return falha("acesso-falhou");
  }

  // O perfil vem do formulário: só vale se estiver na conta do Google conectada.
  let local: Local | undefined;
  try {
    local = (await google.listarLocais(tokens.acesso)).find(
      (l) => l.id === p.perfil,
    );
  } catch (erro) {
    if (!(erro instanceof ErroGoogle)) throw erro;
    await marcarUsada(banco, p.pendenteId);
    return falha("acesso-falhou");
  }
  if (!local) return falha("perfil-desconhecido");

  await banco.query("begin");
  try {
    const resultado = await naTransacao(banco, p, local, tokens);
    await banco.query(resultado.ok ? "commit" : "rollback");
    return resultado;
  } catch (erro) {
    await banco.query("rollback");
    // Outro envio gravou o mesmo perfil ao mesmo tempo: decide de novo, já com ele.
    if ((erro as { code?: string }).code === "23505") {
      const existente = await buscarExistente(banco, p.perfil);
      if (existente) {
        return escolherAcao(existente, p.usuarioId, p.reconectar) ===
          "ja-registrado"
          ? sucesso(existente.id, false)
          : falha("perfil-de-outra-conta");
      }
    }
    throw erro;
  }
}

async function naTransacao(
  banco: Banco,
  p: Pedido,
  local: Local,
  tokens: Tokens,
): Promise<ResultadoDoRegistro> {
  // Trava a conexão: um segundo envio espera aqui e depois a encontra usada.
  if (!(await tokensDaConexao(banco, p, { travar: true })))
    return semConexao(banco, p);

  const existente = await buscarExistente(banco, local.id);
  const acao = escolherAcao(existente, p.usuarioId, p.reconectar);
  if (acao === "outro-perfil") return falha("perfil-diferente");
  if (acao === "de-outra-conta") return falha("perfil-de-outra-conta");
  if (acao === "reconectar" && existente) {
    // Troca a credencial antiga pela nova e volta a conectado (#12).
    await reconectarNaTransacao(banco, {
      usuarioId: p.usuarioId,
      estabelecimentoId: existente.id,
      renovacao: tokens.renovacao,
      usuarioGoogle: tokens.usuarioGoogle,
    });
    await marcarUsada(banco, p.pendenteId);
    return sucesso(existente.id, false);
  }
  if (acao === "ja-registrado" && existente) {
    await marcarUsada(banco, p.pendenteId);
    return sucesso(existente.id, false);
  }

  const { rows: tons } = await banco.query(
    "select id from tons_de_voz where padrao",
  );
  if (!tons[0]) throw new Error("Nenhum tom de voz padrão cadastrado.");
  const { rows } = await banco.query(
    `insert into estabelecimentos (perfil_google, nome, tom_de_voz_id, usuario_google)
     values ($1, $2, $3, $4) returning id`,
    [
      local.id,
      local.titulo.trim() || "Estabelecimento",
      tons[0].id,
      tokens.usuarioGoogle,
    ],
  );
  const id: string = rows[0].id;
  // Só o token de renovação é guardado: o de acesso vence em uma hora.
  await guardarCredencial(banco, id, tokens.renovacao);
  await banco.query(
    `insert into acessos (usuario_id, estabelecimento_id, papel)
     values ($1, $2, 'root')`,
    [p.usuarioId, id],
  );
  await marcarUsada(banco, p.pendenteId);
  return sucesso(id, true);
}
