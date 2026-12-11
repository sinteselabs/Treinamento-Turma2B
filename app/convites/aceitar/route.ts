import { NextResponse, type NextRequest } from "next/server";
import { provedorDeAutenticacao } from "../../../src/auth/escolher";
import { poteDaRequisicao } from "../../../src/auth/sessao";
import { banco } from "../../../src/data/banco";
import { aceitarConvite } from "../../../src/invites/aceite";
import { ROTAS } from "../../../src/ui/menu";

/**
 * Destino do link do convite (UC-06). Abre a sessão quando o link a traz, aceita se o
 * e-mail é o convidado e leva ao Painel; nos outros casos, à tela que explica.
 */
export async function GET(requisicao: NextRequest) {
  const parametros = requisicao.nextUrl.searchParams;
  const codigo = parametros.get("codigo") ?? "";
  const provedor = provedorDeAutenticacao();
  const pote = await poteDaRequisicao();

  const trazEntrada = ["token", "token_hash", "code"].some((p) =>
    parametros.has(p),
  );
  const sessao =
    (trazEntrada ? await provedor.confirmar(pote, parametros) : null) ??
    (await provedor.usuario(pote));

  const { origin } = requisicao.nextUrl;
  if (sessao) {
    const aceite = await aceitarConvite(banco(), sessao, codigo);
    if (aceite.ok) {
      const painel = new URL(ROTAS.painel, origin);
      painel.searchParams.set("estabelecimento", aceite.estabelecimentoId);
      return NextResponse.redirect(painel);
    }
  }
  const destino = new URL("/convites/aceitar/situacao", origin);
  destino.searchParams.set("codigo", codigo);
  return NextResponse.redirect(destino);
}
