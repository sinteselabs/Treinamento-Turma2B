import { NextResponse, type NextRequest } from "next/server";
import { provedorDeAutenticacao } from "../../../src/auth/escolher";
import { poteDaRequisicao } from "../../../src/auth/sessao";
import { concluirEntrada, ROTA_ENTRAR } from "../../../src/auth/servico";
import { banco } from "../../../src/data/banco";

/** Destino do link de entrada: abre a sessão e leva ao Painel ou a "Registrar estabelecimento". */
export async function GET(requisicao: NextRequest) {
  const resultado = await concluirEntrada(
    banco(),
    provedorDeAutenticacao(),
    await poteDaRequisicao(),
    requisicao.nextUrl.searchParams,
  );
  const destino = resultado.ok
    ? resultado.destino
    : `${ROTA_ENTRAR}?erro=${resultado.motivo}`;
  return NextResponse.redirect(new URL(destino, requisicao.nextUrl.origin));
}
