import { afterEach, describe, expect, it, vi } from "vitest";

// notFound() do Next lança um erro especial; aqui, um erro reconhecível.
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("next/server", () => ({ connection: async () => {} }));

const { default: CaixaDeEntrada } =
  await import("../../app/dev/caixa-de-entrada/page");

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("/dev/caixa-de-entrada", () => {
  it("devolve 404 quando o provedor é o Supabase", async () => {
    vi.stubEnv("MESA10_AUTH", "");
    vi.stubEnv("SUPABASE_URL", "https://exemplo.supabase.co");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "publica");
    await expect(CaixaDeEntrada()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("com MESA10_AUTH=supabase também devolve 404", async () => {
    vi.stubEnv("MESA10_AUTH", "supabase");
    vi.stubEnv("SUPABASE_URL", "https://exemplo.supabase.co");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "publica");
    await expect(CaixaDeEntrada()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("com o simulado, mostra a caixa de entrada", async () => {
    vi.stubEnv("MESA10_AUTH", "simulado");
    await expect(CaixaDeEntrada()).resolves.toBeDefined();
  });
});
