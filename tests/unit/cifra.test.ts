import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { cifrar, decifrar } from "../../src/data/cifra";

describe("cifragem", () => {
  beforeEach(() => {
    delete process.env.MESA10_CHAVE_CREDENCIAL_ID;
    delete process.env.MESA10_CHAVES_ANTERIORES;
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

  it("grava o kid e abre com a chave anterior depois da troca", () => {
    const antigo = cifrar("segredo", "loja-1");
    expect(antigo.split(".").slice(0, 2)).toEqual(["v1", "k1"]);
    process.env.MESA10_CHAVES_ANTERIORES = `k1:${process.env.MESA10_CHAVE_CREDENCIAL}`;
    process.env.MESA10_CHAVE_CREDENCIAL = randomBytes(32).toString("base64");
    process.env.MESA10_CHAVE_CREDENCIAL_ID = "k2";
    expect(cifrar("novo", "loja-1").split(".")[1]).toBe("k2");
    expect(decifrar(antigo, "loja-1")).toBe("segredo");
    delete process.env.MESA10_CHAVES_ANTERIORES;
    expect(() => decifrar(antigo, "loja-1")).toThrow(/k1/);
  });

  it.each([2, 3, 4])("recusa texto adulterado na parte %i", (posicao) => {
    const partes = cifrar("segredo", "loja-1").split(".");
    const bytes = Buffer.from(partes[posicao], "base64url");
    bytes[0] ^= 1;
    partes[posicao] = bytes.toString("base64url");
    expect(() => decifrar(partes.join("."), "loja-1")).toThrow();
  });

  it.each([
    "",
    "texto",
    "v2.k1.a.b.c",
    "v1.a.b.c",
    "v1..a.b.c",
    "v1.k1.a.b.c.d",
  ])("recusa formato inválido: %j", (cifrado) => {
    expect(() => decifrar(cifrado, "loja-1")).toThrow(/formato desconhecido/);
  });

  it("recusa um kid com caracteres inválidos", () => {
    process.env.MESA10_CHAVE_CREDENCIAL_ID = "k.2";
    expect(() => cifrar("segredo", "loja-1")).toThrow(
      /MESA10_CHAVE_CREDENCIAL_ID/,
    );
  });

  it("recusa trabalhar sem chave válida", () => {
    delete process.env.MESA10_CHAVE_CREDENCIAL;
    expect(() => cifrar("segredo", "loja-1")).toThrow(
      /MESA10_CHAVE_CREDENCIAL/,
    );
  });
});
