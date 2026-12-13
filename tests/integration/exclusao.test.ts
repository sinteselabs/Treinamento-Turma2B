import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AcessoNegado } from "../../src/access/exigirAcesso";
import { excluirConta } from "../../src/auth/exclusao";
import { guardarCredencial } from "../../src/data/credenciais";
import { excluirEstabelecimento } from "../../src/establishments/exclusao";
import { reconectarNaTransacao } from "../../src/establishments/reconexao";
import type { ClienteGoogle } from "../../src/google/cliente";
import { ErroGoogle } from "../../src/google/erros";
import {
  criarGoogleSimulado,
  TOKEN_DE_RENOVACAO_SIMULADO,
} from "../../src/google/simulado";
import { abrirBancoIsolado } from "./banco-isolado";
import { criarCenario, type Cenario } from "./cenario";

describe("exclusão de conta e de estabelecimento (05-02, #25)", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let c: Cenario;
  const contar = async (tabela: string, onde: string, valor: string) =>
    (
      await banco.client.query(
        `select count(*)::int as n from ${tabela} where ${onde} = $1`,
        [valor],
      )
    ).rows[0].n;

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
    process.env.MESA10_CHAVE_CREDENCIAL = randomBytes(32).toString("base64");
  });
  afterAll(async () => {
    await banco?.fechar();
  });

  let conta: string;

  async function cenarioCompleto() {
    c = await criarCenario(banco.client);
    conta = `accounts/${randomBytes(6).toString("hex")}`;
    await banco.client.query(
      "update estabelecimentos set perfil_google = $2 where id = $1",
      [c.loja, `${conta}/locations/1`],
    );
    await guardarCredencial(banco.client, c.loja, TOKEN_DE_RENOVACAO_SIMULADO);
    await banco.client.query(
      `with a as (insert into avaliacoes (estabelecimento_id, id_google, estrelas, data)
                  values ($1, 'g1', 4, now()) returning id)
       insert into respostas (avaliacao_id, texto, tom_de_voz_id) select id, 'Valeu', $2 from a`,
      [c.loja, c.tom],
    );
    // Convites ao convidado (aceito e pendente, com outra caixa) e a outra pessoa.
    await banco.client.query(
      `insert into convites (estabelecimento_id, email, situacao)
       values ($1, $2, 'aceito'), ($1, upper($2), 'pendente'), ($1, 'outra@example.com', 'pendente')`,
      [c.loja, `${c.convidado}@example.com`],
    );
    await banco.client.query(
      `insert into conexoes_google_pendentes (usuario_id, state_hash)
       values ($1, $2)`,
      [c.convidado, randomBytes(32).toString("hex")],
    );
  }

  it("o convidado exclui a conta: nome, e-mail, acessos, convites e conexões somem", async () => {
    await cenarioCompleto();
    expect(await excluirConta(banco.client, c.convidado)).toEqual({ ok: true });
    expect(await contar("usuarios", "id", c.convidado)).toBe(0);
    expect(await contar("acessos", "usuario_id", c.convidado)).toBe(0);
    expect(
      await contar("convites", "lower(email)", `${c.convidado}@example.com`),
    ).toBe(0);
    expect(
      await contar("conexoes_google_pendentes", "usuario_id", c.convidado),
    ).toBe(0);
    // O resto fica: o convite a outra pessoa, o root e o estabelecimento.
    expect(await contar("convites", "estabelecimento_id", c.loja)).toBe(1);
    expect(await contar("acessos", "usuario_id", c.dono)).toBe(1);
  });

  it("recusa a exclusão da conta enquanto a pessoa é root, sem apagar nada", async () => {
    await cenarioCompleto();
    expect(await excluirConta(banco.client, c.dono)).toEqual({
      ok: false,
      motivo: "root",
      estabelecimentos: ["Loja"],
    });
    expect(await contar("usuarios", "id", c.dono)).toBe(1);
    expect(await contar("acessos", "estabelecimento_id", c.loja)).toBe(2);
  });

  it("o root exclui o estabelecimento: tudo vai junto, o Google é revogado, e a conta pode sair", async () => {
    await cenarioCompleto();
    const google = criarGoogleSimulado();
    await excluirEstabelecimento(banco.client, google, c.dono, c.loja);
    for (const tabela of [
      "avaliacoes",
      "credenciais_google",
      "acessos",
      "convites",
    ])
      expect(await contar(tabela, "estabelecimento_id", c.loja)).toBe(0);
    expect(await contar("estabelecimentos", "id", c.loja)).toBe(0);
    const { rows } = await banco.client.query(
      "select count(*)::int as n from respostas where tom_de_voz_id = $1",
      [c.tom],
    );
    expect(rows[0].n).toBe(0);
    expect(google.cenario.revogacoes()).toEqual([TOKEN_DE_RENOVACAO_SIMULADO]);
    expect(await excluirConta(banco.client, c.dono)).toEqual({ ok: true });
  });

  it("#56: outro estabelecimento na mesma conta Google: não revoga até o último sair", async () => {
    await cenarioCompleto();
    const { rows } = await banco.client.query(
      `with loja as (insert into estabelecimentos (perfil_google, nome, tom_de_voz_id)
                     values ($1, 'Filial', $2) returning id)
       insert into acessos (usuario_id, estabelecimento_id, papel)
       select $3, id, 'root' from loja returning estabelecimento_id as id`,
      [`${conta}/locations/2`, c.tom, c.dono],
    );
    const filial: string = rows[0].id;
    await guardarCredencial(banco.client, filial, TOKEN_DE_RENOVACAO_SIMULADO);
    const google = criarGoogleSimulado();

    await excluirEstabelecimento(banco.client, google, c.dono, c.loja);
    expect(google.cenario.revogacoes()).toEqual([]);
    // A filial continua conectada ao Google.
    await expect(
      google.renovarAcesso(TOKEN_DE_RENOVACAO_SIMULADO),
    ).resolves.toBeTruthy();

    await excluirEstabelecimento(banco.client, google, c.dono, filial);
    expect(google.cenario.revogacoes()).toEqual([TOKEN_DE_RENOVACAO_SIMULADO]);
    await expect(
      google.renovarAcesso(TOKEN_DE_RENOVACAO_SIMULADO),
    ).rejects.toMatchObject({ tipo: "credencial-revogada" });
  });

  it("D-019: mesmo usuário Google em outra conta Business não revoga até o último sair", async () => {
    await cenarioCompleto();
    const outraConta = `accounts/${randomBytes(6).toString("hex")}`;
    await banco.client.query(
      "update estabelecimentos set usuario_google = '111' where id = $1",
      [c.loja],
    );
    const { rows } = await banco.client.query(
      `with loja as (insert into estabelecimentos (perfil_google, nome, tom_de_voz_id, usuario_google)
                     values ($1, 'Outra rede', $2, '111') returning id)
       insert into acessos (usuario_id, estabelecimento_id, papel)
       select $3, id, 'root' from loja returning estabelecimento_id as id`,
      [`${outraConta}/locations/9`, c.tom, c.dono],
    );
    const outra: string = rows[0].id;
    await guardarCredencial(banco.client, outra, TOKEN_DE_RENOVACAO_SIMULADO);
    const google = criarGoogleSimulado();

    await excluirEstabelecimento(banco.client, google, c.dono, c.loja);
    expect(google.cenario.revogacoes()).toEqual([]);
    await excluirEstabelecimento(banco.client, google, c.dono, outra);
    expect(google.cenario.revogacoes()).toEqual([TOKEN_DE_RENOVACAO_SIMULADO]);
  });

  it("D-019: outro usuário Google na mesma conta Business não impede a revogação", async () => {
    await cenarioCompleto();
    await banco.client.query(
      "update estabelecimentos set usuario_google = '222' where id = $1",
      [c.loja],
    );
    await banco.client.query(
      `insert into estabelecimentos (perfil_google, nome, tom_de_voz_id, usuario_google)
       values ($1, 'Filial de outra pessoa', $2, '333')`,
      [`${conta}/locations/2`, c.tom],
    );
    const google = criarGoogleSimulado();
    await excluirEstabelecimento(banco.client, google, c.dono, c.loja);
    expect(google.cenario.revogacoes()).toEqual([TOKEN_DE_RENOVACAO_SIMULADO]);
  });

  it("D-019: com usuário conhecido, um registro antigo da mesma conta, sem usuário, impede", async () => {
    await cenarioCompleto();
    await banco.client.query(
      "update estabelecimentos set usuario_google = '444' where id = $1",
      [c.loja],
    );
    await banco.client.query(
      `insert into estabelecimentos (perfil_google, nome, tom_de_voz_id)
       values ($1, 'Filial antiga', $2)`,
      [`${conta}/locations/3`, c.tom],
    );
    const google = criarGoogleSimulado();
    await excluirEstabelecimento(banco.client, google, c.dono, c.loja);
    expect(google.cenario.revogacoes()).toEqual([]);
  });

  it("D-019: reconexão sem o id do usuário Google apaga o antigo", async () => {
    await cenarioCompleto();
    await banco.client.query(
      "update estabelecimentos set usuario_google = '555' where id = $1",
      [c.loja],
    );
    await reconectarNaTransacao(banco.client, {
      usuarioId: c.dono,
      estabelecimentoId: c.loja,
      renovacao: TOKEN_DE_RENOVACAO_SIMULADO,
      usuarioGoogle: null,
    });
    const { rows } = await banco.client.query(
      "select usuario_google from estabelecimentos where id = $1",
      [c.loja],
    );
    expect(rows[0].usuario_google).toBeNull();
  });

  it("#56: perfil em formato desconhecido não revoga", async () => {
    await cenarioCompleto();
    await banco.client.query(
      "update estabelecimentos set perfil_google = 'perfil-estranho' where id = $1",
      [c.loja],
    );
    const google = criarGoogleSimulado();
    await excluirEstabelecimento(banco.client, google, c.dono, c.loja);
    expect(await contar("estabelecimentos", "id", c.loja)).toBe(0);
    expect(google.cenario.revogacoes()).toEqual([]);
  });

  it("convidado e quem não tem acesso não excluem o estabelecimento", async () => {
    await cenarioCompleto();
    const google = criarGoogleSimulado();
    for (const usuario of [c.convidado, c.estranho])
      await expect(
        excluirEstabelecimento(banco.client, google, usuario, c.loja),
      ).rejects.toBeInstanceOf(AcessoNegado);
    expect(await contar("estabelecimentos", "id", c.loja)).toBe(1);
    expect(google.cenario.revogacoes()).toEqual([]);
  });

  it("falha do Google ao revogar não impede a exclusão", async () => {
    await cenarioCompleto();
    const fora: ClienteGoogle = {
      ...criarGoogleSimulado(),
      revogar: async () => {
        throw new ErroGoogle("indisponivel", "teste");
      },
    };
    await excluirEstabelecimento(banco.client, fora, c.dono, c.loja);
    expect(await contar("estabelecimentos", "id", c.loja)).toBe(0);
  });
});
