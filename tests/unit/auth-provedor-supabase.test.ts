import { beforeEach, describe, expect, it, vi } from "vitest";
import { ErroDoProvedor, type Cookie } from "../../src/auth/provedor";

// Cliente Supabase falso: cada teste diz o que cada chamada de auth devolve.
const supabase = vi.hoisted(() => {
  const auth = {
    signInWithOtp: vi.fn(),
    exchangeCodeForSession: vi.fn(),
    verifyOtp: vi.fn(),
    getUser: vi.fn(),
    signOut: vi.fn(),
  };
  const createServerClient = vi.fn(() => ({ auth }));
  return { auth, createServerClient };
});
vi.mock("@supabase/ssr", () => ({
  createServerClient: supabase.createServerClient,
}));

const { configuracaoSupabase, criarProvedorSupabase } =
  await import("../../src/auth/provedor-supabase");

const { auth } = supabase;
const configuracao = { url: "https://exemplo.supabase.co", chave: "publica" };
const provedor = criarProvedorSupabase(configuracao);
const usuario = {
  id: "00000000-0000-4000-8000-0000000000aa",
  email: "ana@exemplo.com",
  user_metadata: { nome: "Ana" },
};

function pote(cookies: Cookie[] = []) {
  return { getAll: () => cookies, set: vi.fn() };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("provedor Supabase", () => {
  it("só existe com URL e chave pública", () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
    expect(configuracaoSupabase()).toBe(null);
    vi.stubEnv("SUPABASE_URL", configuracao.url);
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", configuracao.chave);
    expect(configuracaoSupabase()).toEqual(configuracao);
    vi.unstubAllEnvs();
  });

  it("criar conta pede o link com o nome e cria o usuário no Supabase", async () => {
    auth.signInWithOtp.mockResolvedValue({ error: null });
    await provedor.enviarLink(pote(), {
      email: "ana@exemplo.com",
      criarConta: true,
      nome: "Ana",
      urlDeRetorno: "http://localhost/auth/confirmar",
    });
    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email: "ana@exemplo.com",
      options: {
        shouldCreateUser: true,
        emailRedirectTo: "http://localhost/auth/confirmar",
        data: { nome: "Ana" },
      },
    });
  });

  it("entrar não cria usuário nem manda nome", async () => {
    auth.signInWithOtp.mockResolvedValue({ error: null });
    await provedor.enviarLink(pote(), {
      email: "ana@exemplo.com",
      criarConta: false,
      urlDeRetorno: "http://localhost/auth/confirmar",
    });
    expect(auth.signInWithOtp.mock.calls[0][0].options).toMatchObject({
      shouldCreateUser: false,
      data: undefined,
    });
  });

  it.each([
    [429, "limite"],
    [500, "falha"],
  ])("erro %i ao enviar vira ErroDoProvedor %s", async (status, motivo) => {
    auth.signInWithOtp.mockResolvedValue({
      error: { status, message: "erro" },
    });
    const envio = provedor.enviarLink(pote(), {
      email: "ana@exemplo.com",
      criarConta: false,
      urlDeRetorno: "http://localhost/auth/confirmar",
    });
    await expect(envio).rejects.toBeInstanceOf(ErroDoProvedor);
    await expect(envio).rejects.toMatchObject({ motivo });
  });

  it("confirma pelo code (PKCE) e devolve o nome do user_metadata", async () => {
    auth.exchangeCodeForSession.mockResolvedValue({
      data: { user: usuario },
      error: null,
    });
    expect(
      await provedor.confirmar(pote(), new URLSearchParams("code=abc")),
    ).toEqual({ id: usuario.id, email: usuario.email, nome: "Ana" });
    expect(auth.exchangeCodeForSession).toHaveBeenCalledWith("abc");
  });

  it("confirma pelo token_hash", async () => {
    auth.verifyOtp.mockResolvedValue({
      data: { user: { ...usuario, user_metadata: {} } },
      error: null,
    });
    expect(
      await provedor.confirmar(pote(), new URLSearchParams("token_hash=h")),
    ).toEqual({ id: usuario.id, email: usuario.email, nome: undefined });
    expect(auth.verifyOtp).toHaveBeenCalledWith({
      token_hash: "h",
      type: "email",
    });
  });

  it("link sem parâmetro, com erro ou sem e-mail não abre sessão", async () => {
    expect(await provedor.confirmar(pote(), new URLSearchParams())).toBe(null);
    auth.exchangeCodeForSession.mockResolvedValue({
      data: { user: null },
      error: { message: "vencido" },
    });
    expect(
      await provedor.confirmar(pote(), new URLSearchParams("code=x")),
    ).toBe(null);
    auth.exchangeCodeForSession.mockResolvedValue({
      data: { user: { id: usuario.id } },
      error: null,
    });
    expect(
      await provedor.confirmar(pote(), new URLSearchParams("code=x")),
    ).toBe(null);
  });

  it("nome que não é texto no user_metadata é ignorado", async () => {
    auth.getUser.mockResolvedValue({
      data: { user: { ...usuario, user_metadata: { nome: 42 } } },
      error: null,
    });
    expect(await provedor.usuario(pote())).toMatchObject({ nome: undefined });
  });

  it("usuario devolve null quando o Supabase diz que não há sessão", async () => {
    auth.getUser.mockResolvedValue({
      data: { user: null },
      error: { message: "sem sessão" },
    });
    expect(await provedor.usuario(pote())).toBe(null);
  });

  it("lê e grava os cookies pelo pote e sai pelo Supabase", async () => {
    const cookies = [{ name: "sb-x-auth-token", value: "v" }];
    const p = pote(cookies);
    auth.signOut.mockResolvedValue({ error: null });
    await provedor.sair(p);
    expect(auth.signOut).toHaveBeenCalled();

    const [url, chave, opcoes] = supabase.createServerClient.mock
      .calls[0] as unknown as [
      string,
      string,
      {
        cookies: {
          getAll: () => Cookie[];
          setAll: (
            l: { name: string; value: string; options: object }[],
          ) => void;
        };
      },
    ];
    expect([url, chave]).toEqual([configuracao.url, configuracao.chave]);
    expect(opcoes.cookies.getAll()).toEqual(cookies);
    opcoes.cookies.setAll([
      { name: "sb-x-auth-token", value: "", options: { maxAge: 0 } },
    ]);
    expect(p.set).toHaveBeenCalledWith("sb-x-auth-token", "", { maxAge: 0 });
  });
});
