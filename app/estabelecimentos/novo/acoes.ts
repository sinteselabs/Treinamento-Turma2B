"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { exigirUsuario, origemDaRequisicao } from "../../../src/auth/sessao";
import { banco } from "../../../src/data/banco";
import {
  COOKIE_DA_CONEXAO,
  COOKIE_OPCOES,
  iniciarConexao,
  ROTA_DE_RETORNO,
} from "../../../src/establishments/conexao";
import {
  alvoDaReconexao,
  alvoValido,
  COOKIE_DA_RECONEXAO,
  enderecoDaTela,
} from "../../../src/establishments/reconexao";
import { registrarEstabelecimento } from "../../../src/establishments/registro";
import { clienteGoogle } from "../../../src/google/escolher";
import { importarSemFalhar } from "../../../src/reviews/importacao";
import { ROTAS } from "../../../src/ui";

/**
 * "Conectar com o Google": abre a conexão pendente e leva ao consentimento do Google.
 * Com o campo `reconectar` (#12), guarda o estabelecimento pedido para a volta.
 */
export async function conectarComGoogle(dados: FormData): Promise<void> {
  const usuario = await exigirUsuario();
  const loja = await cookies();
  const reconectar = alvoValido(dados.get("reconectar"));
  if (reconectar) {
    const alvo = await alvoDaReconexao(banco(), usuario.id, reconectar);
    if (alvo.situacao === "negado")
      redirect(enderecoDaTela({ reconectar, erro: "reconexao-negada" }));
    loja.set(COOKIE_DA_RECONEXAO, reconectar, COOKIE_OPCOES);
  } else loja.delete(COOKIE_DA_RECONEXAO);
  const { pendenteId, endereco } = await iniciarConexao(
    banco(),
    clienteGoogle(),
    {
      usuarioId: usuario.id,
      redirectUri: `${await origemDaRequisicao()}${ROTA_DE_RETORNO}`,
    },
  );
  loja.set(COOKIE_DA_CONEXAO, pendenteId, COOKIE_OPCOES);
  redirect(endereco);
}

/** Registra (ou reconecta) o perfil escolhido e leva ao Painel do estabelecimento. */
export async function registrarPerfil(dados: FormData): Promise<void> {
  const usuario = await exigirUsuario();
  const loja = await cookies();
  const perfil = dados.get("perfil");
  const reconectar = alvoValido(dados.get("reconectar"));
  const conexao = await banco().connect();
  let resultado;
  let quebrou = false;
  try {
    resultado = await registrarEstabelecimento(conexao, clienteGoogle(), {
      usuarioId: usuario.id,
      pendenteId: loja.get(COOKIE_DA_CONEXAO)?.value ?? "",
      perfil: typeof perfil === "string" ? perfil : "",
      reconectar,
    });
  } catch (erro) {
    quebrou = true;
    throw erro;
  } finally {
    // Depois de um erro, a conexão é descartada em vez de voltar ao pool.
    conexao.release(quebrou);
  }
  if (resultado.ok) {
    // Importação dos últimos 90 dias (02-03) depois da resposta: o dono vai ao Painel
    // sem esperar. Se já terminou antes, não faz nada.
    const id = resultado.estabelecimentoId;
    after(() => importarSemFalhar(banco, clienteGoogle, id));
    loja.delete(COOKIE_DA_CONEXAO);
    loja.delete(COOKIE_DA_RECONEXAO);
    redirect(`${ROTAS.painel}?estabelecimento=${resultado.estabelecimentoId}`);
  }
  // Com perfil de outra conta, diferente ou inválido, a conexão segue valendo para
  // escolher outro.
  if (resultado.motivo === "expirada" || resultado.motivo === "acesso-falhou")
    loja.delete(COOKIE_DA_CONEXAO);
  redirect(enderecoDaTela({ reconectar, erro: resultado.motivo }));
}
