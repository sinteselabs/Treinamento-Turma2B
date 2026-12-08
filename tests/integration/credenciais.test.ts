import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { guardarCredencial, lerCredencial } from "../../src/data/credenciais";
import { abrirBancoIsolado } from "./banco-isolado";

describe("credencial do Google", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let loja: string;
  const segredo = "segredo-de-exemplo";

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
    // Chave gerada para o teste: nunca é gravada.
    process.env.MESA10_CHAVE_CREDENCIAL = randomBytes(32).toString("base64");
    const { rows } = await banco.client.query(
      `with tom as (insert into tons_de_voz (nome, instrucao) values ('t', 'i') returning id)
       insert into estabelecimentos (perfil_google, nome, tom_de_voz_id)
       select 'perfil-1', 'Loja', id from tom returning id`,
    );
    loja = rows[0].id;
    await guardarCredencial(banco.client, loja, segredo);
  });

  afterAll(async () => {
    await banco?.fechar();
  });

  it("não aparece em texto aberto na tabela", async () => {
    const { rows } = await banco.client.query(
      "select * from credenciais_google",
    );
    expect(JSON.stringify(rows)).not.toContain(segredo);
  });

  it("é lida de volta pelo servidor e pode ser trocada", async () => {
    expect(await lerCredencial(banco.client, loja)).toBe(segredo);
    await guardarCredencial(banco.client, loja, "outro-segredo");
    expect(await lerCredencial(banco.client, loja)).toBe("outro-segredo");
  });

  it.each(["", "   ", "\t\n "])(
    "recusa segredo vazio ou só com espaços (%j) e mantém o guardado",
    async (vazio) => {
      await expect(
        guardarCredencial(banco.client, loja, vazio),
      ).rejects.toThrow("A credencial do Google não pode ser vazia.");
      expect(await lerCredencial(banco.client, loja)).not.toBeNull();
    },
  );

  it("o banco recusa um segredo gravado sem cifrar", async () => {
    await expect(
      banco.client.query("update credenciais_google set segredo_cifrado = $1", [
        segredo,
      ]),
    ).rejects.toMatchObject({ code: "23514" });
  });
});
