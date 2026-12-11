// O lado de quem recebe o convite (05-01, UC-06): abrir o link, pedir a entrada e aceitar.
// Não passa por exigirAcesso porque a pessoa ainda não tem acesso; o que autoriza é o
// código do link junto com a sessão do mesmo e-mail.
import {
  ErroDoProvedor,
  type PoteDeCookies,
  type ProvedorDeAutenticacao,
  type UsuarioDoProvedor,
} from "../auth/provedor";
import {
  buscarUsuarioPorEmail,
  buscarUsuarioPorId,
  criarUsuario,
  type Banco,
} from "../auth/usuarios";
import { validarEntrada } from "../auth/validacao";
import { enderecoDoConvite, expirarVencidos } from "./convites";
import { codigoValido, passoDoConvite, type Situacao } from "./regras";

export type ConviteAberto = {
  id: string;
  email: string;
  situacao: Situacao;
  estabelecimento: string;
};

export async function buscarConvite(
  banco: Banco,
  codigo: string,
  agora: Date = new Date(),
): Promise<ConviteAberto | null> {
  if (!codigoValido(codigo)) return null;
  await expirarVencidos(banco, agora, codigo);
  const { rows } = await banco.query(
    `select c.id, c.email, c.situacao, e.nome as estabelecimento
       from convites c join estabelecimentos e on e.id = c.estabelecimento_id
      where c.id = $1`,
    [codigo],
  );
  return rows[0] ?? null;
}

/** O que a tela do convite deve mostrar a quem abriu o link. Não grava o aceite. */
export async function situacaoDoConvite(
  banco: Banco,
  sessao: UsuarioDoProvedor | null,
  codigo: string,
  agora: Date = new Date(),
) {
  const convite = await buscarConvite(banco, codigo, agora);
  const visitante = sessao && {
    email: sessao.email,
    temConta: (await buscarUsuarioPorId(banco, sessao.id)) !== null,
  };
  // Sem sessão, a tela pede o nome só a quem ainda não tem conta.
  const temConta = convite
    ? (await buscarUsuarioPorEmail(banco, convite.email)) !== null
    : false;
  return { passo: passoDoConvite(convite, visitante), convite, temConta };
}

export type ResultadoDoAceite =
  | { ok: true; estabelecimentoId: string }
  | { ok: false; erroNome?: string; erro?: string };

/** Aceita o convite com a sessão aberta, criando a conta quando ainda não existe. */
export async function aceitarConvite(
  banco: Banco,
  sessao: UsuarioDoProvedor,
  codigo: string,
  nomeInformado?: string,
  agora: Date = new Date(),
): Promise<ResultadoDoAceite> {
  const { passo } = await situacaoDoConvite(banco, sessao, codigo, agora);

  if (passo === "informar-nome") {
    const nome = (nomeInformado ?? sessao.nome ?? "").trim();
    const email = sessao.email.toLowerCase();
    const erroNome = validarEntrada("criar", { nome, email }).nome;
    if (erroNome) return { ok: false, erroNome };
    const criou = await criarUsuario(banco, { id: sessao.id, nome, email });
    // Não gravou e o id não existe: o e-mail já tem conta com outro id.
    if (!criou && !(await buscarUsuarioPorId(banco, sessao.id)))
      return {
        ok: false,
        erro: "Não foi possível entrar com este e-mail. Fale com o suporte do Mesa10.",
      };
  } else if (passo !== "aceitar") return { ok: false };

  // Um comando só: o link vale uma vez, mesmo com dois cliques ao mesmo tempo.
  const { rows } = await banco.query(
    `with aceito as (
       update convites set situacao = 'aceito'
        where id = $1 and situacao = 'pendente' and lower(email) = lower($2)
       returning estabelecimento_id
     ), acesso as (
       insert into acessos (usuario_id, estabelecimento_id, papel)
       select $3::uuid, estabelecimento_id, 'convidado' from aceito
       on conflict do nothing
     )
     select estabelecimento_id from aceito`,
    [codigo, sessao.email, sessao.id],
  );
  return rows[0]
    ? { ok: true, estabelecimentoId: rows[0].estabelecimento_id }
    : { ok: false };
}

export type ResultadoDaEntrada =
  { ok: true } | { ok: false; erroNome?: string; erro?: string };

/** Envia à pessoa convidada um link de entrada que volta a este convite. */
export async function pedirEntradaDoConvite(
  banco: Banco,
  provedor: ProvedorDeAutenticacao,
  pote: PoteDeCookies,
  pedido: { codigo: string; nome: string; origem: string; agora?: Date },
): Promise<ResultadoDaEntrada> {
  const convite = await buscarConvite(banco, pedido.codigo, pedido.agora);
  if (convite?.situacao !== "pendente") return { ok: false };

  const { email } = convite;
  const nome = pedido.nome.trim();
  const criarConta = (await buscarUsuarioPorEmail(banco, email)) === null;
  if (criarConta) {
    const erroNome = validarEntrada("criar", { nome, email }).nome;
    if (erroNome) return { ok: false, erroNome };
  }
  try {
    await provedor.enviarLink(pote, {
      email,
      criarConta,
      nome: criarConta ? nome : undefined,
      urlDeRetorno: enderecoDoConvite(convite.id, pedido.origem),
    });
  } catch (erro) {
    if (!(erro instanceof ErroDoProvedor)) throw erro;
    return {
      ok: false,
      erro: "Não foi possível enviar o link agora. Tente de novo em alguns minutos.",
    };
  }
  return { ok: true };
}
