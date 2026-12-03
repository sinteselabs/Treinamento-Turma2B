import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { abrirBancoIsolado } from "./banco-isolado";

describe("esquema do banco", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let usuario: string, outro: string, tom: string, loja: string, aval: string;

  const inserir = async (sql: string, valores: unknown[] = []) =>
    (await banco.client.query(sql, valores)).rows[0]?.id as string;
  const novoUsuario = (email: string) =>
    inserir(
      "insert into usuarios (id, nome, email) values ($1, 'A', $2) returning id",
      [randomUUID(), email],
    );
  const novaLoja = (perfil: string) =>
    inserir(
      `insert into estabelecimentos (perfil_google, nome, tom_de_voz_id)
       values ($1, 'Loja', $2) returning id`,
      [perfil, tom],
    );
  const acesso = (u: string, papel: string) =>
    inserir(
      "insert into acessos (usuario_id, estabelecimento_id, papel) values ($1, $2, $3)",
      [u, loja, papel],
    );
  const avaliar = () =>
    inserir(
      `insert into avaliacoes (estabelecimento_id, id_google, estrelas, data)
       values ($1, 'g-1', 5, now()) returning id`,
      [loja],
    );
  const responder = () =>
    inserir(
      "insert into respostas (avaliacao_id, texto, tom_de_voz_id) values ($1, 'Oi', $2)",
      [aval, tom],
    );

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
    tom = await inserir(
      "insert into tons_de_voz (nome, instrucao) values ('t', 'i') returning id",
    );
    usuario = await novoUsuario("dono@example.com");
    outro = await novoUsuario("outro@example.com");
    loja = await novaLoja("perfil-1");
    await acesso(usuario, "root");
    aval = await avaliar();
    await responder();
  });

  afterAll(async () => {
    await banco?.fechar();
  });

  it("recusa um perfil do Google registrado duas vezes", async () => {
    await expect(novaLoja("perfil-1")).rejects.toMatchObject({ code: "23505" });
  });

  it("recusa a mesma avaliação duas vezes no estabelecimento", async () => {
    await expect(avaliar()).rejects.toMatchObject({ code: "23505" });
  });

  it("recusa duas respostas para a mesma avaliação", async () => {
    await expect(responder()).rejects.toMatchObject({ code: "23505" });
  });

  it("recusa dois acessos do mesmo usuário ao estabelecimento", async () => {
    await expect(acesso(usuario, "convidado")).rejects.toMatchObject({
      code: "23505",
    });
  });

  it("recusa um segundo root no estabelecimento", async () => {
    await expect(acesso(outro, "root")).rejects.toMatchObject({
      code: "23505",
    });
  });

  it("recusa o mesmo e-mail com outra caixa", async () => {
    await expect(novoUsuario("DONO@example.com")).rejects.toMatchObject({
      code: "23505",
    });
  });

  it("não tem campo de e-mail na avaliação", async () => {
    const { rows } = await banco.client.query(
      `select column_name from information_schema.columns
       where table_schema = current_schema() and table_name = 'avaliacoes'`,
    );
    expect(
      rows.map((r) => r.column_name).filter((c) => c.includes("mail")),
    ).toEqual([]);
  });

  it("apaga avaliações, respostas e acessos junto com o estabelecimento", async () => {
    await banco.client.query("delete from estabelecimentos where id = $1", [
      loja,
    ]);
    const { rows } = await banco.client.query(
      `select (select count(*) from avaliacoes) + (select count(*) from respostas)
            + (select count(*) from acessos) as total`,
    );
    expect(Number(rows[0].total)).toBe(0);
  });
});
