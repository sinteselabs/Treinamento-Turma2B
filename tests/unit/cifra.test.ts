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

  const zerada = Buffer.alloc(32).toString("base64");
  const chavesInvalidas = [
    ["curta", randomBytes(16).toString("base64")],
    ["longa", randomBytes(48).toString("base64")],
    ["base64 não canônico", "A".repeat(43) + "!"],
    ["sem o preenchimento", randomBytes(32).toString("base64").slice(0, -1)],
    ["toda zerada", zerada],
  ];

  it.each(chavesInvalidas)("recusa a chave atual %s", (_, chave) => {
    process.env.MESA10_CHAVE_CREDENCIAL = chave;
    expect(() => cifrar("segredo", "loja-1")).toThrow(
      /MESA10_CHAVE_CREDENCIAL/,
    );
  });

  it.each(chavesInvalidas)("recusa a chave anterior %s", (_, chave) => {
    const antigo = cifrar("segredo", "loja-1");
    process.env.MESA10_CHAVES_ANTERIORES = `k1:${chave}`;
    process.env.MESA10_CHAVE_CREDENCIAL_ID = "k2";
    expect(() => decifrar(antigo, "loja-1")).toThrow(
      /MESA10_CHAVES_ANTERIORES/,
    );
  });

  it("aceita kid de 32 caracteres e recusa o de 33", () => {
    process.env.MESA10_CHAVE_CREDENCIAL_ID = "k".repeat(32);
    expect(decifrar(cifrar("segredo", "loja-1"), "loja-1")).toBe("segredo");
    process.env.MESA10_CHAVE_CREDENCIAL_ID = "k".repeat(33);
    expect(() => cifrar("segredo", "loja-1")).toThrow(
      /MESA10_CHAVE_CREDENCIAL_ID/,
    );
    expect(() =>
      decifrar(
        `v1.${"k".repeat(33)}.${"a".repeat(16)}.${"b".repeat(22)}.c`,
        "loja-1",
      ),
    ).toThrow(/formato desconhecido/);
  });

  it("o kid faz parte do AAD: trocar o kid não abre", () => {
    const chave = process.env.MESA10_CHAVE_CREDENCIAL;
    const original = cifrar("segredo", "loja-1");
    // A mesma chave sob outro nome: só o AAD impede a troca.
    process.env.MESA10_CHAVES_ANTERIORES = `k9:${chave}`;
    const trocado = original.replace(/^v1\.k1\./, "v1.k9.");
    expect(() => decifrar(trocado, "loja-1")).toThrow();
  });

  it.each([
    ["sem kid", (c: string) => c],
    ["sem a chave", () => "k1"],
    ["com kid vazio", (c: string) => `:${c}`],
    ["com kid inválido", (c: string) => `k.1:${c}`],
    ["com dois-pontos a mais", (c: string) => `k1:${c}:x`],
    ["com item vazio", (c: string) => `k1:${c},`],
    ["com kid repetido", (c: string) => `k1:${c},k1:${c}`],
  ])("recusa a lista de chaves anteriores %s", (_, montar) => {
    const antigo = cifrar("segredo", "loja-1");
    process.env.MESA10_CHAVES_ANTERIORES = montar(
      process.env.MESA10_CHAVE_CREDENCIAL!,
    );
    process.env.MESA10_CHAVE_CREDENCIAL = randomBytes(32).toString("base64");
    process.env.MESA10_CHAVE_CREDENCIAL_ID = "k2";
    expect(() => decifrar(antigo, "loja-1")).toThrow(
      /MESA10_CHAVES_ANTERIORES/,
    );
  });
});
