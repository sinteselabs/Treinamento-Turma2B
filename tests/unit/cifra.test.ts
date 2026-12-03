import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { cifrar, decifrar } from "../../src/data/cifra";

describe("cifragem", () => {
  beforeEach(() => {
    process.env.MESA10_CHAVE_CREDENCIAL = randomBytes(32).toString("base64");
  });

  it("abre o que cifrou, com um texto diferente a cada vez", () => {
    const a = cifrar("segredo", "loja-1");
    expect(a).not.toBe(cifrar("segredo", "loja-1"));
    expect(decifrar(a, "loja-1")).toBe("segredo");
  });

  it("não abre em outro estabelecimento nem com outra chave", () => {
    const a = cifrar("segredo", "loja-1");
    expect(() => decifrar(a, "loja-2")).toThrow();
    process.env.MESA10_CHAVE_CREDENCIAL = randomBytes(32).toString("base64");
    expect(() => decifrar(a, "loja-1")).toThrow();
  });

  it("recusa trabalhar sem chave válida", () => {
    delete process.env.MESA10_CHAVE_CREDENCIAL;
    expect(() => cifrar("segredo", "loja-1")).toThrow(
      /MESA10_CHAVE_CREDENCIAL/,
    );
  });
});
