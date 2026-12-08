// Registro do estabelecimento (02-02): estabelecimento, credencial cifrada e acesso root
// numa única transação (D-008), a partir de uma conexão com o Google já autorizada.
import { guardarCredencial } from "../data/credenciais";
import type { ClienteGoogle, Local, Tokens } from "../google/cliente";
import { ErroGoogle } from "../google/erros";
import { marcarUsada, tokensDaConexao, type Banco } from "./conexao";
import { escolherAcao, type EstabelecimentoExistente } from "./escolha";

export type MotivoDoRegistro =
  | "expirada"
  | "acesso-falhou"
  | "perfil-desconhecido"
  | "perfil-de-outra-conta"
  | "reconexao";

export type ResultadoDoRegistro =
  | { ok: true; estabelecimentoId: string; novo: boolean }
  | { ok: false; motivo: MotivoDoRegistro };

type Pedido = { usuarioId: string; pendenteId: string; perfil: string };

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
  return existente && escolherAcao(existente, p.usuarioId) === "ja-registrado"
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
  const tokens = await tokensDaConexao(banco, p);
  if (!tokens) return semConexao(banco, p);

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
        return escolherAcao(existente, p.usuarioId) === "ja-registrado"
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
  const acao = escolherAcao(existente, p.usuarioId);
  if (acao === "de-outra-conta") return falha("perfil-de-outra-conta");
  // A reconexão de um estabelecimento desconectado é a #12.
  if (acao === "reconectar") return falha("reconexao");
  if (acao === "ja-registrado" && existente) {
    await marcarUsada(banco, p.pendenteId);
    return sucesso(existente.id, false);
  }

  const { rows: tons } = await banco.query(
    "select id from tons_de_voz where padrao",
  );
  if (!tons[0]) throw new Error("Nenhum tom de voz padrão cadastrado.");
  const { rows } = await banco.query(
    `insert into estabelecimentos (perfil_google, nome, tom_de_voz_id)
     values ($1, $2, $3) returning id`,
    [local.id, local.titulo.trim() || "Estabelecimento", tons[0].id],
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
