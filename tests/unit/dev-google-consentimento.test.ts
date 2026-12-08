import { afterEach, describe, expect, it, vi } from "vitest";

// notFound() do Next lança um erro especial; aqui, um erro reconhecível.
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: () => {
    throw new Error("NEXT_REDIRECT");
  },
}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ host: "localhost:3000" }),
  cookies: async () => ({ getAll: () => [] }),
}));

const { default: Consentimento } =
  await import("../../app/dev/google/consentimento/page");
const { retornoPermitido } =
  await import("../../app/dev/google/consentimento/retorno");

const ORIGEM = "http://localhost:3000";
const pedido = (busca: Record<string, string>) => ({
  searchParams: Promise.resolve(busca),
});
const valido = { state: "s", redirect_uri: `${ORIGEM}/google/retorno` };

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("/dev/google/consentimento", () => {
  it("devolve 404 com o Google real", async () => {
    vi.stubEnv("MESA10_GOOGLE", "real");
    await expect(Consentimento(pedido(valido))).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
  });

  it("devolve 404 em produção, mesmo pedindo o simulado", async () => {
    vi.stubEnv("MESA10_GOOGLE", "simulado");
    vi.stubEnv("VERCEL_ENV", "production");
    await expect(Consentimento(pedido(valido))).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
  });

  it("com o simulado, mostra a tela", async () => {
    vi.stubEnv("MESA10_GOOGLE", "simulado");
    vi.stubEnv("VERCEL_ENV", "");
    await expect(Consentimento(pedido(valido))).resolves.toBeDefined();
  });

  it("com o simulado, recusa retorno para outro endereço", async () => {
    vi.stubEnv("MESA10_GOOGLE", "simulado");
    vi.stubEnv("VERCEL_ENV", "");
    await expect(
      Consentimento(pedido({ ...valido, redirect_uri: "https://x.com/" })),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });
});

describe("retorno da tela simulada", () => {
  it("aceita só a rota de retorno da mesma origem, sem parâmetros", () => {
    expect(retornoPermitido(`${ORIGEM}/google/retorno`, ORIGEM)).toBe(
      `${ORIGEM}/google/retorno`,
    );
    expect(retornoPermitido("/google/retorno", ORIGEM)).toBe(
      `${ORIGEM}/google/retorno`,
    );
    for (const endereco of [
      "https://mal.example/google/retorno",
      "//mal.example/google/retorno",
      `${ORIGEM}/google/retorno?code=x`,
      `${ORIGEM}/google/retorno#x`,
      `${ORIGEM}/painel`,
      "javascript:alert(1)",
      undefined,
    ])
      expect(retornoPermitido(endereco, ORIGEM)).toBeNull();
  });
});
