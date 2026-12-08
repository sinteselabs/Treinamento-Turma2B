import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { abrirBancoIsolado } from "./banco-isolado";
import { criarCenario, type Cenario } from "./cenario";

describe("root obrigatório e convites", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let c: Cenario;
  const sql = (texto: string, valores: unknown[] = []) =>
    banco.client.query(texto, valores);
  const semRoot = { code: "23514", constraint: "acessos_root_obrigatorio" };
  const convidar = (email: string, situacao = "pendente") =>
    sql(
      "insert into convites (estabelecimento_id, email, situacao) values ($1, $2, $3)",
      [c.loja, email, situacao],
    );

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
  });

  // Cada teste ganha a sua loja: nenhum depende do que outro mudou.
  beforeEach(async () => {
    c = await criarCenario(banco.client);
  });

  afterAll(async () => {
    await banco?.fechar();
  });

  it("recusa rebaixar o root", async () => {
    await expect(
      sql("update acessos set papel = 'convidado' where usuario_id = $1", [
        c.dono,
      ]),
    ).rejects.toMatchObject(semRoot);
  });

  it("recusa remover o acesso do root ou apagar o usuário root", async () => {
    await expect(
      sql("delete from acessos where usuario_id = $1", [c.dono]),
    ).rejects.toMatchObject(semRoot);
    await expect(
      sql("delete from usuarios where id = $1", [c.dono]),
    ).rejects.toMatchObject(semRoot);
  });

  const trocar = (usuario: string, papel: string) =>
    sql("update acessos set papel = $2 where usuario_id = $1", [
      usuario,
      papel,
    ]);

  // Transação no cliente compartilhado: se algo falhar no meio, o rollback a fecha e os
  // próximos testes não rodam dentro dela. Depois de um commit, o rollback só avisa.
  async function emTransacao(corpo: () => Promise<void>) {
    await sql("begin");
    try {
      await corpo();
    } finally {
      await sql("rollback");
    }
  }

  it("aceita passar o root a outra pessoa na mesma transação", async () => {
    // Ordem obrigatória: rebaixar primeiro, promover depois.
    await emTransacao(async () => {
      await trocar(c.dono, "convidado");
      await trocar(c.convidado, "root");
      await expect(sql("commit")).resolves.toBeDefined();
    });
  });

  it("recusa promover antes de rebaixar (índice acessos_um_root)", async () => {
    await emTransacao(async () => {
      await expect(trocar(c.convidado, "root")).rejects.toMatchObject({
        code: "23505",
        constraint: "acessos_um_root",
      });
    });
  });

  it("recusa um segundo convite pendente, mesmo com outra caixa", async () => {
    await convidar("pessoa@example.com");
    await expect(convidar("PESSOA@example.com")).rejects.toMatchObject({
      code: "23505",
    });
    await expect(
      convidar("pessoa@example.com", "expirado"),
    ).resolves.toBeDefined();
  });

  it("recusa convite com e-mail vazio ou só com espaços", async () => {
    for (const email of ["", "   "]) {
      await expect(convidar(email)).rejects.toMatchObject({ code: "23514" });
    }
  });

  it("exige o id do Auth ao criar o usuário", async () => {
    await expect(
      sql("insert into usuarios (nome, email) values ('A', $1)", [
        `${randomUUID()}@example.com`,
      ]),
    ).rejects.toMatchObject({ code: "23502" });
  });

  it("apagar o estabelecimento leva root, convites e credencial", async () => {
    await sql(
      "insert into credenciais_google (estabelecimento_id, segredo_cifrado) values ($1, $2)",
      [c.loja, `v1.k1.${"a".repeat(16)}.${"b".repeat(22)}.c`],
    );
    await sql("delete from estabelecimentos where id = $1", [c.loja]);
    const { rows } = await sql(
      `select (select count(*) from acessos where estabelecimento_id = $1)
            + (select count(*) from convites where estabelecimento_id = $1)
            + (select count(*) from credenciais_google where estabelecimento_id = $1)
            as total`,
      [c.loja],
    );
    expect(Number(rows[0].total)).toBe(0);
  });
});
