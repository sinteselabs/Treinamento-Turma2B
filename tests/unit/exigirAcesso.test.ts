import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { AcessoNegado, exigirAcesso } from "../../src/access/exigirAcesso";

const dono = randomUUID();
const convidado = randomUUID();
const loja = randomUUID();
const outraLoja = randomUUID();
const acessos: Record<string, string> = {
  [`${dono} ${loja}`]: "root",
  [`${convidado} ${loja}`]: "convidado",
};

// Banco de mentira: responde como a tabela de acessos.
const banco = {
  query: async (_sql: string, [u, e]: string[]) => {
    const papel = acessos[`${u} ${e}`];
    return { rows: papel ? [{ papel }] : [] };
  },
} as unknown as Parameters<typeof exigirAcesso>[0];

describe("exigirAcesso", () => {
  it("deixa o root fazer tudo no seu estabelecimento", async () => {
    await expect(exigirAcesso(banco, dono, loja, "root")).resolves.toBe("root");
    await expect(exigirAcesso(banco, dono, loja, "convidado")).resolves.toBe(
      "root",
    );
  });

  it("deixa o convidado só ler métricas", async () => {
    await expect(
      exigirAcesso(banco, convidado, loja, "convidado"),
    ).resolves.toBe("convidado");
    await expect(exigirAcesso(banco, convidado, loja, "root")).rejects.toThrow(
      AcessoNegado,
    );
  });

  it("nega tudo a quem não tem acesso", async () => {
    await expect(
      exigirAcesso(banco, randomUUID(), loja, "convidado"),
    ).rejects.toThrow(AcessoNegado);
  });

  it("não deixa o acesso a um estabelecimento valer para outro", async () => {
    await expect(
      exigirAcesso(banco, dono, outraLoja, "convidado"),
    ).rejects.toThrow(AcessoNegado);
  });

  it("nega identificador malformado", async () => {
    await expect(exigirAcesso(banco, "x", loja, "convidado")).rejects.toThrow(
      AcessoNegado,
    );
  });
});
