import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { guardarCredencial, lerCredencial } from "../../src/data/credenciais";
import { abrirBancoIsolado } from "./banco-isolado";
import { criarCenario } from "./cenario";

describe("textos obrigatórios, tom padrão e formato da credencial", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  const sql = (texto: string, valores: unknown[] = []) =>
    banco.client.query(texto, valores);
  const recusa = { code: "23514" };

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
    // Chave gerada para o teste: nunca é gravada.
    process.env.MESA10_CHAVE_CREDENCIAL = randomBytes(32).toString("base64");
    delete process.env.MESA10_CHAVE_CREDENCIAL_ID;
    delete process.env.MESA10_CHAVES_ANTERIORES;
  });

  afterAll(async () => {
    await banco?.fechar();
  });

  it.each(["", "   "])(
    "recusa usuário com nome ou e-mail %j",
    async (vazio) => {
      await expect(
        sql("insert into usuarios (id, nome, email) values ($1, $2, $3)", [
          randomUUID(),
          vazio,
          `${randomUUID()}@example.com`,
        ]),
      ).rejects.toMatchObject(recusa);
      await expect(
        sql("insert into usuarios (id, nome, email) values ($1, 'A', $2)", [
          randomUUID(),
          vazio,
        ]),
      ).rejects.toMatchObject(recusa);
    },
  );

  it.each(["", " \t "])(
    "recusa tom de voz com nome ou instrução %j",
    async (vazio) => {
      await expect(
        sql("insert into tons_de_voz (nome, instrucao) values ($1, 'i')", [
          vazio,
        ]),
      ).rejects.toMatchObject(recusa);
      await expect(
        sql("insert into tons_de_voz (nome, instrucao) values ($1, $2)", [
          `tom-${randomUUID()}`,
          vazio,
        ]),
      ).rejects.toMatchObject(recusa);
    },
  );

  it("aceita um só tom padrão (tons_de_voz_um_padrao)", async () => {
    const padrao = () =>
      sql(
        "insert into tons_de_voz (nome, instrucao, padrao) values ($1, 'i', true)",
        [`tom-${randomUUID()}`],
      );
    // A migração 0006 já criou o padrão: um segundo é recusado.
    await expect(padrao()).rejects.toMatchObject({
      code: "23505",
      constraint: "tons_de_voz_um_padrao",
    });
  });

  const iv = "a".repeat(16);
  const tag = "b".repeat(22);

  it.each([
    ["sem kid", `v1..${iv}.${tag}.c`],
    ["com kid de 33 caracteres", `v1.${"k".repeat(33)}.${iv}.${tag}.c`],
    ["com o iv curto", `v1.k1.${"a".repeat(15)}.${tag}.c`],
    ["com o iv longo", `v1.k1.${"a".repeat(17)}.${tag}.c`],
    ["com a tag curta", `v1.k1.${iv}.${"b".repeat(21)}.c`],
    ["com a tag longa", `v1.k1.${iv}.${"b".repeat(23)}.c`],
    ["sem dados", `v1.k1.${iv}.${tag}.`],
    ["no formato antigo frouxo", "v1.a.b.c."],
  ])("recusa a credencial %s", async (_, cifrado) => {
    const { loja } = await criarCenario(banco.client);
    await expect(
      sql(
        "insert into credenciais_google (estabelecimento_id, segredo_cifrado) values ($1, $2)",
        [loja, cifrado],
      ),
    ).rejects.toMatchObject(recusa);
  });

  it("aceita kid de 32 caracteres no formato da credencial", async () => {
    const { loja } = await criarCenario(banco.client);
    await expect(
      sql(
        "insert into credenciais_google (estabelecimento_id, segredo_cifrado) values ($1, $2)",
        [loja, `v1.${"k".repeat(32)}.${iv}.${tag}.c`],
      ),
    ).resolves.toBeDefined();
  });

  it("lerCredencial devolve null quando não há credencial", async () => {
    const { loja } = await criarCenario(banco.client);
    expect(await lerCredencial(banco.client, loja)).toBeNull();
  });

  it("aceita o id do estabelecimento em maiúsculas", async () => {
    const { loja } = await criarCenario(banco.client);
    await guardarCredencial(banco.client, loja.toUpperCase(), "segredo");
    expect(await lerCredencial(banco.client, loja.toUpperCase())).toBe(
      "segredo",
    );
    expect(await lerCredencial(banco.client, loja)).toBe("segredo");
  });

  it.each(["", "nao-e-uuid", "123"])(
    "recusa id de estabelecimento malformado %j antes do banco",
    async (id) => {
      const mensagem = /Identificador de estabelecimento inválido/;
      await expect(lerCredencial(banco.client, id)).rejects.toThrow(mensagem);
      await expect(
        guardarCredencial(banco.client, id, "segredo"),
      ).rejects.toThrow(mensagem);
    },
  );

  it("recusa guardar um segredo vazio", async () => {
    const { loja } = await criarCenario(banco.client);
    await expect(guardarCredencial(banco.client, loja, "")).rejects.toThrow(
      /não pode ser vazia/,
    );
  });
});
