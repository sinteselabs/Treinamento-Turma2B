import { describe, expect, it } from "vitest";
import {
  clienteGoogle,
  googleSimuladoAtivo,
  tipoDeClienteGoogle,
} from "../../src/google/escolher";

const credenciais = { GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "segredo" };

describe("escolha do cliente do Google", () => {
  it("MESA10_GOOGLE=simulado usa o simulado, mesmo com credenciais", () => {
    expect(
      tipoDeClienteGoogle({ MESA10_GOOGLE: "simulado", ...credenciais }),
    ).toBe("simulado");
  });

  it("vazio usa o real quando há credenciais, senão o simulado", () => {
    expect(tipoDeClienteGoogle({ ...credenciais })).toBe("real");
    expect(tipoDeClienteGoogle({ GOOGLE_CLIENT_ID: "id" })).toBe("simulado");
    expect(tipoDeClienteGoogle({})).toBe("simulado");
  });

  it("recusa o simulado em produção", () => {
    expect(() =>
      tipoDeClienteGoogle({
        MESA10_GOOGLE: "simulado",
        VERCEL_ENV: "production",
      }),
    ).toThrow(/produção/);
    expect(() => tipoDeClienteGoogle({ NODE_ENV: "production" })).toThrow(
      /GOOGLE_CLIENT_ID/,
    );
    expect(
      tipoDeClienteGoogle({ NODE_ENV: "production", ...credenciais }),
    ).toBe("real");
  });

  it("real sem credenciais falha com mensagem clara", () => {
    expect(() => clienteGoogle({ MESA10_GOOGLE: "real" })).toThrow(
      /GOOGLE_CLIENT_SECRET/,
    );
  });

  it("o simulado é um só por processo", () => {
    const env = { MESA10_GOOGLE: "simulado" };
    expect(clienteGoogle(env)).toBe(googleSimuladoAtivo(env));
    expect(googleSimuladoAtivo({ ...credenciais })).toBeNull();
  });
});
