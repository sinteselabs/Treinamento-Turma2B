import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AcessoNegado } from "../../src/access/exigirAcesso";
import {
  listarTons,
  salvarTom,
  tomDoEstabelecimento,
} from "../../src/establishments/tom";
import { abrirBancoIsolado } from "./banco-isolado";
import { criarCenario, type Cenario } from "./cenario";

const CORDIAL = "00000000-0000-4000-8000-000000000003";
const DIRETO = "00000000-0000-4000-8000-000000000004";

describe("tom da IA (03-01)", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let c: Cenario;

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
  });
  afterAll(async () => {
    await banco?.fechar();
  });
  beforeEach(async () => {
    c = await criarCenario(banco.client);
  });

  it("a migração cria os tons provisórios, com o padrão primeiro na lista", async () => {
    const tons = await listarTons(banco.client);
    expect(tons.slice(0, 1)).toEqual([
      { id: CORDIAL, nome: "Cordial (provisório)", padrao: true },
    ]);
    expect(tons.map((t) => t.id)).toContain(DIRETO);
  });

  it("o root salva outro tom", async () => {
    expect(await salvarTom(banco.client, c.dono, c.loja, DIRETO)).toEqual({
      ok: true,
      tom: { id: DIRETO, nome: "Direto (provisório)", padrao: false },
    });
    expect(await tomDoEstabelecimento(banco.client, c.loja)).toBe(DIRETO);
  });

  it("convidado e quem não tem acesso são recusados no servidor", async () => {
    for (const usuario of [c.convidado, c.estranho]) {
      await expect(
        salvarTom(banco.client, usuario, c.loja, DIRETO),
      ).rejects.toBeInstanceOf(AcessoNegado);
    }
    expect(await tomDoEstabelecimento(banco.client, c.loja)).toBe(c.tom);
  });

  it("tom fora da lista é recusado e o anterior continua", async () => {
    for (const tom of [randomUUID(), "não-é-um-id"]) {
      expect(await salvarTom(banco.client, c.dono, c.loja, tom)).toEqual({
        ok: false,
        motivo: "tom-desconhecido",
      });
    }
    expect(await tomDoEstabelecimento(banco.client, c.loja)).toBe(c.tom);
  });

  it("estabelecimento malformado não chega ao banco", async () => {
    expect(await tomDoEstabelecimento(banco.client, "x")).toBe(null);
    await expect(
      salvarTom(banco.client, c.dono, "x", DIRETO),
    ).rejects.toBeInstanceOf(AcessoNegado);
  });
});
