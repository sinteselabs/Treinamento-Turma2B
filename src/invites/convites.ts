// Convites do lado do root (05-01, FR-11): enviar e acompanhar. As duas operações passam
// por exigirAcesso com o papel "root", não importa de onde venha a chamada.
import { exigirAcesso } from "../access/exigirAcesso";
import {
  ErroDoProvedor,
  type PoteDeCookies,
  type ProvedorDeAutenticacao,
} from "../auth/provedor";
import { buscarUsuarioPorEmail, type Banco } from "../auth/usuarios";
import { normalizarEmail, validarEntrada } from "../auth/validacao";
import { limiteDeValidade, type Situacao } from "./regras";

export const ROTA_ACEITAR = "/convites/aceitar";

export type Convite = {
  id: string;
  email: string;
  situacao: Situacao;
  enviadoEm: Date;
};

// O link é aberto no navegador de outra pessoa: o envio não lê nem grava os cookies de
// quem convida.
const SEM_COOKIES: PoteDeCookies = { getAll: () => [], set: () => {} };

export function enderecoDoConvite(codigo: string, origem: string): string {
  const url = new URL(ROTA_ACEITAR, origem);
  url.searchParams.set("codigo", codigo);
  return url.toString();
}

/**
 * Marca como "expirado" o que passou da validade. Com `convite`, mexe só nele: é o caso
 * da tela do link, aberta sem sessão.
 */
export async function expirarVencidos(
  banco: Banco,
  agora: Date,
  convite: string | null = null,
) {
  await banco.query(
    `update convites set situacao = 'expirado'
      where situacao = 'pendente' and criado_em <= $1 and ($2::uuid is null or id = $2)`,
    [limiteDeValidade(agora), convite],
  );
}

export type ResultadoDoEnvio =
  { ok: true; email: string } | { ok: false; erro: string };

export async function enviarConvite(
  banco: Banco,
  provedor: ProvedorDeAutenticacao,
  pedido: {
    usuarioId: string;
    estabelecimentoId: string;
    email: string;
    origem: string;
    agora?: Date;
  },
): Promise<ResultadoDoEnvio> {
  const { usuarioId, estabelecimentoId, origem, agora = new Date() } = pedido;
  await exigirAcesso(banco, usuarioId, estabelecimentoId, "root");

  const email = normalizarEmail(pedido.email);
  const invalido = validarEntrada("entrar", { nome: "", email }).email;
  if (invalido) return { ok: false, erro: invalido };

  const convidado = await buscarUsuarioPorEmail(banco, email);
  if (convidado?.id === usuarioId)
    return {
      ok: false,
      erro: "Este é o seu próprio e-mail. Você já tem acesso.",
    };
  if (convidado) {
    const { rowCount } = await banco.query(
      "select 1 from acessos where usuario_id = $1 and estabelecimento_id = $2",
      [convidado.id, estabelecimentoId],
    );
    if (rowCount)
      return {
        ok: false,
        erro: "Este e-mail já tem acesso a este estabelecimento.",
      };
  }

  await expirarVencidos(banco, agora);
  // Reenviar um pendente renova o prazo do mesmo convite (D-011): não nasce outro.
  const { rows } = await banco.query(
    `insert into convites (estabelecimento_id, email, criado_em) values ($1, $2, $3)
     on conflict (estabelecimento_id, lower(email)) where situacao = 'pendente'
     do update set criado_em = excluded.criado_em
     returning id`,
    [estabelecimentoId, email, agora],
  );

  try {
    await provedor.enviarLink(SEM_COOKIES, {
      email,
      criarConta: !convidado,
      urlDeRetorno: enderecoDoConvite(rows[0].id, origem),
    });
  } catch (erro) {
    const limite = erro instanceof ErroDoProvedor && erro.motivo === "limite";
    const causa = limite ? "Muitos envios agora." : "O e-mail não saiu.";
    return {
      ok: false,
      erro: `${causa} O convite ficou como pendente: envie de novo em alguns minutos.`,
    };
  }
  return { ok: true, email };
}

/** Os convites do estabelecimento, do envio mais recente ao mais antigo. */
export async function listarConvites(
  banco: Banco,
  usuarioId: string,
  estabelecimentoId: string,
  agora: Date = new Date(),
): Promise<Convite[]> {
  await exigirAcesso(banco, usuarioId, estabelecimentoId, "root");
  await expirarVencidos(banco, agora);
  const { rows } = await banco.query(
    `select id, email, situacao, criado_em as "enviadoEm" from convites
      where estabelecimento_id = $1 order by criado_em desc, id`,
    [estabelecimentoId],
  );
  return rows;
}
