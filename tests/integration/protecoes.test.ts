import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AcessoNegado, exigirAcesso } from "../../src/access/exigirAcesso";
import { abrirBancoIsolado } from "./banco-isolado";
import { criarCenario, type Cenario } from "./cenario";

const TABELAS = [
  "acessos",
  "avaliacoes",
  "conexoes_google_pendentes",
  "convites",
  "credenciais_google",
  "estabelecimentos",
  "respostas",
  "schema_migrations",
  "tons_de_voz",
  "usuarios",
  "uso_ia",
];

describe("domínios, autorização e RLS", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let c: Cenario;
  const sql = (texto: string, valores: unknown[] = []) =>
    banco.client.query(texto, valores);

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
    c = await criarCenario(banco.client);
  });

  afterAll(async () => {
    await banco?.fechar();
  });

  it.each([
    "update estabelecimentos set situacao = 'x'",
    "update acessos set papel = 'x' where papel = 'convidado'",
    "insert into convites (estabelecimento_id, email, situacao) select id, 'a@example.com', 'x' from estabelecimentos",
    "insert into avaliacoes (estabelecimento_id, id_google, estrelas, data) select id, 'a', 0, now() from estabelecimentos",
    "insert into avaliacoes (estabelecimento_id, id_google, estrelas, data) select id, 'b', 6, now() from estabelecimentos",
    "insert into avaliacoes (estabelecimento_id, id_google, estrelas, data, situacao) select id, 'c', 5, now(), 'x' from estabelecimentos",
    "with a as (insert into avaliacoes (estabelecimento_id, id_google, estrelas, data) select id, 'd', 5, now() from estabelecimentos returning id) insert into respostas (avaliacao_id, texto, tom_de_voz_id, situacao) select a.id, 'Oi', t.id, 'x' from a, tons_de_voz t",
    "insert into uso_ia (mes) values ('2026-12-02')",
    "insert into uso_ia (mes, custo) values ('2026-12-01', -1)",
  ])("o banco recusa valor fora do domínio: %s", async (comando) => {
    await expect(sql(comando)).rejects.toMatchObject({ code: "23514" });
  });

  it("autoriza cada papel com os acessos do banco real", async () => {
    const pedir = (
      usuario: string,
      papel: "root" | "convidado",
      loja = c.loja,
    ) => exigirAcesso(banco.client, usuario, loja, papel);
    await expect(pedir(c.dono, "root")).resolves.toBe("root");
    await expect(pedir(c.dono, "convidado")).resolves.toBe("root");
    await expect(pedir(c.convidado, "convidado")).resolves.toBe("convidado");
    await expect(pedir(c.convidado, "root")).rejects.toThrow(AcessoNegado);
    await expect(pedir(c.estranho, "convidado")).rejects.toThrow(AcessoNegado);
    await expect(pedir(c.dono, "convidado", randomUUID())).rejects.toThrow(
      AcessoNegado,
    );
  });

  it("liga o RLS em todas as tabelas, sem nenhuma política", async () => {
    const { rows } = await sql(
      `select relname, relrowsecurity from pg_class
       where relnamespace = current_schema()::regnamespace and relkind = 'r'`,
    );
    expect(rows.map((r) => r.relname).sort()).toEqual([...TABELAS].sort());
    expect(rows.filter((r) => !r.relrowsecurity)).toEqual([]);
    const politicas = await sql(
      "select tablename from pg_policies where schemaname = current_schema()",
    );
    expect(politicas.rows).toEqual([]);
  });

  it("um papel sem política não lê nem grava, mesmo com permissão na tabela", async () => {
    const papel = `teste_${randomUUID().replaceAll("-", "")}`;
    // O papel só existe dentro da transação: o rollback o remove.
    await sql("begin");
    try {
      const { rows } = await sql("select current_schema() as esquema");
      await sql(`create role ${papel}`);
      await sql(`grant usage on schema ${rows[0].esquema} to ${papel}`);
      await sql(
        `grant select, insert on all tables in schema ${rows[0].esquema} to ${papel}`,
      );
      await sql(`set local role ${papel}`);
      for (const tabela of TABELAS) {
        expect((await sql(`select * from ${tabela}`)).rows).toEqual([]);
      }
      await expect(
        sql("insert into uso_ia (mes) values ('2027-01-01')"),
      ).rejects.toMatchObject({ code: "42501" });
    } finally {
      await sql("rollback");
    }
  });
});
