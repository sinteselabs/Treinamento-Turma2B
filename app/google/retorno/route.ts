import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { origemDaRequisicao, usuarioAtual } from "../../../src/auth/sessao";
import { ROTA_ENTRAR } from "../../../src/auth/servico";
import { banco } from "../../../src/data/banco";
import {
  apagarCookieDepoisDe,
  concluirConexao,
  COOKIE_DA_CONEXAO,
  ROTA_DE_RETORNO,
} from "../../../src/establishments/conexao";
import {
  COOKIE_DA_RECONEXAO,
  enderecoDaTela,
} from "../../../src/establishments/reconexao";
import { clienteGoogle } from "../../../src/google/escolher";

/**
 * Retorno do consentimento do Google (02-02): confere o state, troca o código e volta a
 * "Registrar estabelecimento", que lista os perfis. O código nunca é repetido adiante.
 */
export async function GET(requisicao: NextRequest) {
  const destino = (caminho: string) =>
    NextResponse.redirect(new URL(caminho, requisicao.nextUrl.origin));
  const usuario = await usuarioAtual();
  if (!usuario) return destino(ROTA_ENTRAR);

  const loja = await cookies();
  const q = requisicao.nextUrl.searchParams;
  const resultado = await concluirConexao(banco(), clienteGoogle(), {
    usuarioId: usuario.id,
    pendenteId: loja.get(COOKIE_DA_CONEXAO)?.value,
    state: q.get("state"),
    codigo: q.get("code"),
    erro: q.get("error"),
    redirectUri: `${await origemDaRequisicao()}${ROTA_DE_RETORNO}`,
  });
  // Numa reconexão, a tela volta ao estabelecimento que o dono pediu.
  const reconectar = loja.get(COOKIE_DA_RECONEXAO)?.value;
  if (resultado.ok) return destino(enderecoDaTela({ reconectar }));
  if (apagarCookieDepoisDe(resultado.motivo)) loja.delete(COOKIE_DA_CONEXAO);
  return destino(enderecoDaTela({ reconectar, erro: resultado.motivo }));
}
