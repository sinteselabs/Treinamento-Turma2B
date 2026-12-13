// Proxy (o antigo middleware do Next). Duas coisas, e só elas:
// 1. Checagem otimista: rota interna sem cookie de sessão vai a "Entrar". A checagem de
//    verdade é exigirUsuario() em cada tela (src/auth/sessao.ts).
// 2. Com o Supabase, renova a sessão e grava os cookies novos na resposta, como o
//    @supabase/ssr pede: Server Components não conseguem gravar cookies.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { tipoDeProvedor } from "./src/auth/escolher";
import { temCookieDeSessao } from "./src/auth/provedor";
import { configuracaoSupabase } from "./src/auth/provedor-supabase";

/** Rotas internas: só com sessão. */
export const ROTAS_INTERNAS = [
  "/painel",
  "/tom-da-ia",
  "/convites",
  "/estabelecimentos",
  "/conta",
];

export function ehRotaInterna(caminho: string): boolean {
  // O link do convite abre sem sessão (UC-06): a própria rota confere o código e o e-mail.
  if (
    caminho === "/convites/aceitar" ||
    caminho.startsWith("/convites/aceitar/")
  )
    return false;
  return ROTAS_INTERNAS.some(
    (r) => caminho === r || caminho.startsWith(`${r}/`),
  );
}

export async function proxy(requisicao: NextRequest) {
  const caminho = requisicao.nextUrl.pathname;
  const nomes = requisicao.cookies.getAll().map((c) => c.name);

  if (ehRotaInterna(caminho) && !temCookieDeSessao(nomes)) {
    return NextResponse.redirect(new URL("/entrar", requisicao.url));
  }

  let resposta = NextResponse.next({ request: requisicao });
  const supabase = configuracaoSupabase();
  if (tipoDeProvedor() === "supabase" && supabase && temCookieDeSessao(nomes)) {
    const cliente = createServerClient(supabase.url, supabase.chave, {
      cookies: {
        getAll: () => requisicao.cookies.getAll(),
        setAll: (lista) => {
          for (const { name, value } of lista)
            requisicao.cookies.set(name, value);
          resposta = NextResponse.next({ request: requisicao });
          for (const { name, value, options } of lista)
            resposta.cookies.set(name, value, options);
        },
      },
    });
    await cliente.auth.getUser();
  }
  return resposta;
}

export const config = {
  // Fora: arquivos do Next, ícones e imagens, e a rota de saúde (só /api/saude, exata):
  // sem as chaves do Supabase o proxy falharia antes dela e o monitor veria 500, não 503.
  matcher: [
    "/((?!api/saude$|_next/static|_next/image|icon.svg|favicon.ico).*)",
  ],
};
