import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { semear } from "../../db/seed.mjs";
import { exigirAcesso } from "../../src/access/exigirAcesso";
import { abrirBancoIsolado } from "./banco-isolado";

describe("dados de desenvolvimento", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
    await semear(banco.client);
    await semear(banco.client);
  });

  afterAll(async () => {
    await banco?.fechar();
  });

  it("cria um dono, um convidado, dois estabelecimentos e avaliações, sem repetir", async () => {
    const { rows } = await banco.client.query(
      `select (select count(*)::int from usuarios) as usuarios,
              (select count(*)::int from estabelecimentos) as lojas,
              (select count(*)::int from avaliacoes) as avaliacoes`,
    );
    expect(rows[0]).toEqual({ usuarios: 2, lojas: 2, avaliacoes: 3 });
  });

  it("a autorização lê os acessos do banco", async () => {
    const { rows } = await banco.client.query(
      "select usuario_id, estabelecimento_id, papel from acessos where papel = 'convidado'",
    );
    const { usuario_id, estabelecimento_id } = rows[0];
    await expect(
      exigirAcesso(banco.client, usuario_id, estabelecimento_id, "convidado"),
    ).resolves.toBe("convidado");
    await expect(
      exigirAcesso(banco.client, usuario_id, estabelecimento_id, "root"),
    ).rejects.toThrow("Acesso negado");
  });
});
