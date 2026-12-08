import { describe, expect, it } from "vitest";
import { ErroGoogle } from "../../src/google/erros";
import {
  ocultarSempre,
  redigir,
  redigirValor,
  registrar,
} from "../../src/google/redacao";

describe("redação de tokens e segredos", () => {
  it("oculta os formatos conhecidos do Google", () => {
    const texto =
      "acesso ya29.a0AfB_byC-xyz renovacao 1//0gAbC-def segredo GOCSPX-abc_123";
    const r = redigir(texto);
    expect(r).not.toMatch(/ya29\.|1\/\/0g|GOCSPX-/);
    expect(r).toBe("acesso [oculto] renovacao [oculto] segredo [oculto]");
  });

  it("oculta Bearer e pares chave=valor", () => {
    expect(redigir("Authorization: Bearer abc.def")).toBe(
      "Authorization: Bearer [oculto]",
    );
    expect(
      redigir("code=4/0Ab&client_secret=xyz&refresh_token=r1&state=s1"),
    ).toBe(
      "code=[oculto]&client_secret=[oculto]&refresh_token=[oculto]&state=s1",
    );
    expect(redigir('{"access_token":"qualquer-coisa","x":1}')).toBe(
      '{"access_token":"[oculto]","x":1}',
    );
  });

  it("oculta valores registrados mesmo sem formato conhecido", () => {
    ocultarSempre("simulado-acesso-segredo-42");
    expect(redigir("falhou com simulado-acesso-segredo-42")).toBe(
      "falhou com [oculto]",
    );
  });

  it("oculta campos sensíveis em objetos", () => {
    expect(
      redigirValor({
        operacao: "renovar",
        tokens: { acesso: "x", renovacao: "y" },
        refreshToken: "z",
        lista: ["ya29.abc"],
      }),
    ).toEqual({
      operacao: "renovar",
      tokens: "[oculto]",
      refreshToken: "[oculto]",
      lista: ["[oculto]"],
    });
  });

  it("o log do módulo sai sempre redigido", () => {
    const linhas: string[] = [];
    registrar(
      "erro com ya29.abc",
      { acesso: "ya29.abc", detalhe: "Bearer ya29.abc", status: 401 },
      (l) => linhas.push(l),
    );
    expect(linhas).toHaveLength(1);
    expect(linhas[0]).not.toContain("ya29");
    expect(linhas[0]).toContain("[mesa10:google]");
    expect(linhas[0]).toContain('"status":401');
  });

  it("a mensagem de erro sai redigida", () => {
    const erro = new ErroGoogle("inesperado", "token 1//0gSegredo");
    expect(erro.message).not.toContain("1//0g");
  });
});
