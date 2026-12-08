// A sessão no Next: liga cookies() e headers() ao provedor. "Usuário atual" para todas
// as rotas internas e para a 05-01. Só no servidor.
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { banco } from "../data/banco";
import { provedorDeAutenticacao } from "./escolher";
import type { PoteDeCookies } from "./provedor";
import { ROTA_ENTRAR } from "./servico";
import { buscarUsuarioPorId, type UsuarioDoSistema } from "./usuarios";

/** Os cookies desta requisição. Num Server Component a gravação é ignorada: o proxy renova. */
export async function poteDaRequisicao(): Promise<PoteDeCookies> {
  const loja = await cookies();
  return {
    getAll: () => loja.getAll().map(({ name, value }) => ({ name, value })),
    set: (name, value, options) => {
      try {
        loja.set({ name, value, ...options });
      } catch {
        // Server Components não gravam cookies; Server Actions e Route Handlers gravam.
      }
    },
  };
}

/** Origem pública desta requisição, para montar o link de entrada. */
export async function origemDaRequisicao(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const protocolo =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  return `${protocolo}://${host}`;
}

/** O usuário da sessão, já no registro do sistema; null sem sessão válida. */
export async function usuarioAtual(): Promise<UsuarioDoSistema | null> {
  const doProvedor = await provedorDeAutenticacao().usuario(
    await poteDaRequisicao(),
  );
  return doProvedor ? buscarUsuarioPorId(banco(), doProvedor.id) : null;
}

/** Para as telas internas: sem sessão, leva a "Entrar". */
export async function exigirUsuario(): Promise<UsuarioDoSistema> {
  const usuario = await usuarioAtual();
  if (!usuario) redirect(ROTA_ENTRAR);
  return usuario;
}
