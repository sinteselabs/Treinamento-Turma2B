"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { exigirUsuario, origemDaRequisicao } from "../../../src/auth/sessao";
import { banco } from "../../../src/data/banco";
import {
  COOKIE_DA_CONEXAO,
  COOKIE_OPCOES,
  iniciarConexao,
  ROTA_DE_RETORNO,
} from "../../../src/establishments/conexao";
import { registrarEstabelecimento } from "../../../src/establishments/registro";
import { clienteGoogle } from "../../../src/google/escolher";
import { ROTAS } from "../../../src/ui";

/** "Conectar com o Google": abre a conexão pendente e leva ao consentimento do Google. */
export async function conectarComGoogle(): Promise<void> {
  const usuario = await exigirUsuario();
  const { pendenteId, endereco } = await iniciarConexao(
    banco(),
    clienteGoogle(),
    {
      usuarioId: usuario.id,
      redirectUri: `${await origemDaRequisicao()}${ROTA_DE_RETORNO}`,
    },
  );
  (await cookies()).set(COOKIE_DA_CONEXAO, pendenteId, COOKIE_OPCOES);
  redirect(endereco);
}

/** Registra o perfil escolhido e leva ao Painel do estabelecimento novo. */
export async function registrarPerfil(dados: FormData): Promise<void> {
  const usuario = await exigirUsuario();
  const loja = await cookies();
  const perfil = dados.get("perfil");
  const conexao = await banco().connect();
  let resultado;
  let quebrou = false;
  try {
    resultado = await registrarEstabelecimento(conexao, clienteGoogle(), {
      usuarioId: usuario.id,
      pendenteId: loja.get(COOKIE_DA_CONEXAO)?.value ?? "",
      perfil: typeof perfil === "string" ? perfil : "",
    });
  } catch (erro) {
    quebrou = true;
    throw erro;
  } finally {
    // Depois de um erro, a conexão é descartada em vez de voltar ao pool.
    conexao.release(quebrou);
  }
  if (resultado.ok) {
    loja.delete(COOKIE_DA_CONEXAO);
    redirect(`${ROTAS.painel}?estabelecimento=${resultado.estabelecimentoId}`);
  }
  // Com perfil de outra conta ou inválido, a conexão segue valendo para escolher outro.
  if (resultado.motivo === "expirada" || resultado.motivo === "acesso-falhou")
    loja.delete(COOKIE_DA_CONEXAO);
  redirect(`${ROTAS.registrarEstabelecimento}?erro=${resultado.motivo}`);
}
