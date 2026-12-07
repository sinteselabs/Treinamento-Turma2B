// Supabase Auth com link de entrada por e-mail, sem senha (D-007).
// Precisa de SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY (chave pública "anon"), nunca no repositório.
import { createServerClient } from "@supabase/ssr";
import {
  ErroDoProvedor,
  type PoteDeCookies,
  type ProvedorDeAutenticacao,
  type UsuarioDoProvedor,
} from "./provedor";
import { registrar } from "./registro";

type Configuracao = { url: string; chave: string };

export function configuracaoSupabase(): Configuracao | null {
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_PUBLISHABLE_KEY;
  return url && chave ? { url, chave } : null;
}

function cliente({ url, chave }: Configuracao, pote: PoteDeCookies) {
  return createServerClient(url, chave, {
    cookies: {
      getAll: () => pote.getAll(),
      setAll: (lista) => {
        for (const { name, value, options } of lista) {
          pote.set(name, value, options);
        }
      },
    },
  });
}

function paraUsuario(
  user: {
    id: string;
    email?: string;
    user_metadata?: Record<string, unknown>;
  } | null,
): UsuarioDoProvedor | null {
  if (!user?.email) return null;
  const nome = user.user_metadata?.nome;
  return {
    id: user.id,
    email: user.email,
    nome: typeof nome === "string" ? nome : undefined,
  };
}

export function criarProvedorSupabase(
  configuracao: Configuracao,
): ProvedorDeAutenticacao {
  return {
    tipo: "supabase",

    async enviarLink(pote, { email, criarConta, nome, urlDeRetorno }) {
      const { error } = await cliente(configuracao, pote).auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: criarConta,
          emailRedirectTo: urlDeRetorno,
          // O nome também vai para usuarios.nome ao confirmar (spec 01-04).
          data: criarConta && nome ? { nome } : undefined,
        },
      });
      if (error) {
        registrar("falha ao enviar o link", {
          status: error.status,
          para: email,
        });
        throw new ErroDoProvedor(
          error.status === 429 ? "limite" : "falha",
          error.message,
        );
      }
      registrar("link de entrada enviado", { para: email });
    },

    async confirmar(pote, parametros) {
      const auth = cliente(configuracao, pote).auth;
      const codigo = parametros.get("code");
      const tokenHash = parametros.get("token_hash");
      const resposta = codigo
        ? await auth.exchangeCodeForSession(codigo)
        : tokenHash
          ? await auth.verifyOtp({ token_hash: tokenHash, type: "email" })
          : null;
      if (!resposta || resposta.error) return null;
      return paraUsuario(resposta.data.user);
    },

    async usuario(pote) {
      const { data, error } = await cliente(configuracao, pote).auth.getUser();
      return error ? null : paraUsuario(data.user);
    },

    async sair(pote) {
      await cliente(configuracao, pote).auth.signOut();
    },
  };
}
