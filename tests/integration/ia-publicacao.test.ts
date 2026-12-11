import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { guardarCredencial } from "../../src/data/credenciais";
import {
  criarGoogleSimulado,
  TOKEN_DE_RENOVACAO_SIMULADO,
  type ClienteGoogleSimulado,
} from "../../src/google/simulado";
import { publicarDoEstabelecimento } from "../../src/reviews/publicacao";
import { abrirBancoIsolado } from "./banco-isolado";
import { lojaComTom, novaAvaliacao } from "./ia-cenario";

const agora = new Date("2026-12-08T12:00:00Z");

describe("publicação das respostas no Google (03-03, T-014)", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let google: ClienteGoogleSimulado;
  let loja: string;
  let local: string;
  let publicacoes: string[];
  const ref = { avaliacao: "g1" } as { local: string; avaliacao: string };
  const publicar = () => publicarDoEstabelecimento(banco.client, google, loja);
  const respostaNoGoogle = async () =>
    (
      await google.lerResposta(
        (await google.renovarAcesso(TOKEN_DE_RENOVACAO_SIMULADO)).acesso,
        ref,
      )
    )?.texto ?? null;
  const estado = async () =>
    (
      await banco.client.query(
        `select a.situacao as avaliacao, a.respondida_pelo_dono as dono,
                r.situacao as resposta, r.texto
           from avaliacoes a join respostas r on r.avaliacao_id = a.id`,
      )
    ).rows[0];

  /** Avaliação pendente no banco e no Google, com a resposta gerada pela IA. */
  async function gerada(nome = "Ana Souza", texto = "Olá, [nome]! Obrigado.") {
    google.cenario.adicionarAvaliacao({ reviewId: "g1" }, local);
    const id = await novaAvaliacao(banco.client, loja, agora, {
      idGoogle: "g1",
      nome,
    });
    await banco.client.query(
      `insert into respostas (avaliacao_id, texto, tom_de_voz_id)
       select $1, $2, tom_de_voz_id from estabelecimentos where id = $3`,
      [id, texto, loja],
    );
  }

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
    process.env.MESA10_CHAVE_CREDENCIAL = randomBytes(32).toString("base64");
  });
  afterAll(async () => {
    await banco?.fechar();
  });
  beforeEach(async () => {
    await banco.client.query("delete from avaliacoes");
    google = criarGoogleSimulado({ semDados: true, agora: () => agora });
    publicacoes = [];
    const original = google.publicarResposta.bind(google);
    google.publicarResposta = (a, p) => {
      publicacoes.push(p.texto);
      return original(a, p);
    };
    ({ loja } = await lojaComTom(banco.client));
    local = `accounts/teste/locations/${randomUUID()}`;
    ref.local = local;
    await banco.client.query(
      "update estabelecimentos set perfil_google = $2 where id = $1",
      [loja, local],
    );
    await guardarCredencial(banco.client, loja, TOKEN_DE_RENOVACAO_SIMULADO);
  });

  it("publica com o primeiro nome e a avaliação passa a respondida", async () => {
    await gerada();
    expect(await publicar()).toEqual({
      situacao: "publicado",
      publicadas: 1,
      jaRespondidas: 0,
    });
    expect(await respostaNoGoogle()).toBe("Olá, Ana! Obrigado.");
    expect(await estado()).toMatchObject({
      avaliacao: "respondida",
      resposta: "publicada",
      texto: "Olá, Ana! Obrigado.",
    });
  });

  it("avaliação que sumiu do Google sai da fila e não fica pendente (#51)", async () => {
    // Existe no banco, mas não no Google: o Google responde "não encontrada".
    const id = await novaAvaliacao(banco.client, loja, agora, {
      idGoogle: "g1",
    });
    await banco.client.query(
      `insert into respostas (avaliacao_id, texto, tom_de_voz_id)
       select $1, 'Olá! Obrigado.', tom_de_voz_id from estabelecimentos where id = $2`,
      [id, loja],
    );
    expect(await publicar()).toMatchObject({ situacao: "publicado" });
    expect(await estado()).toMatchObject({
      avaliacao: "antiga",
      resposta: "falha",
    });
    expect(publicacoes).toEqual([]);
    // Nenhuma nova tentativa na rodada seguinte.
    expect(await publicar()).toMatchObject({ publicadas: 0, jaRespondidas: 0 });
    const { rows } = await banco.client.query(
      "select count(*)::int as n from avaliacoes where situacao = 'pendente'",
    );
    expect(rows[0].n).toBe(0);
  });

  it("sem nome utilizável, publica sem o nome e sem [nome]", async () => {
    await gerada("J.");
    await publicar();
    expect(await respostaNoGoogle()).toBe("Olá! Obrigado.");
  });

  it("publicação repetida não publica duas vezes", async () => {
    await gerada();
    await publicar();
    expect(await publicar()).toMatchObject({ publicadas: 0 });
    expect(publicacoes).toHaveLength(1);
  });

  it("falha temporária guarda a resposta e tenta de novo na próxima rodada", async () => {
    await gerada();
    google.cenario.falharProximas("indisponivel");
    expect(await publicar()).toMatchObject({
      situacao: "falhou",
      motivo: "indisponivel",
    });
    expect(await estado()).toMatchObject({
      avaliacao: "pendente",
      resposta: "gerada",
    });
    expect(await publicar()).toMatchObject({ publicadas: 1 });
    expect(publicacoes).toHaveLength(1);
  });

  it("publicou no Google mas não gravou: reconhece pelo texto e não publica de novo", async () => {
    await gerada();
    const acesso = (await google.renovarAcesso(TOKEN_DE_RENOVACAO_SIMULADO))
      .acesso;
    await google.publicarResposta(acesso, {
      ...ref,
      texto: "Olá, Ana! Obrigado.",
    });
    publicacoes = [];
    expect(await publicar()).toMatchObject({ publicadas: 1 });
    expect(publicacoes).toEqual([]);
    expect(await estado()).toMatchObject({ resposta: "publicada" });
  });

  it("avaliação já respondida pelo dono no Google: não publica por cima", async () => {
    await gerada();
    google.cenario.responderComoDono(ref, "Obrigado, respondi eu.");
    expect(await publicar()).toMatchObject({ publicadas: 0, jaRespondidas: 1 });
    expect(publicacoes).toEqual([]);
    expect(await respostaNoGoogle()).toBe("Obrigado, respondi eu.");
    expect(await estado()).toMatchObject({
      avaliacao: "respondida",
      dono: true,
      resposta: "falha",
    });
  });

  it("credencial revogada marca o estabelecimento como desconectado", async () => {
    await gerada();
    google.cenario.revogar();
    expect(await publicar()).toEqual({ situacao: "desconectado" });
    const { rows } = await banco.client.query(
      "select situacao from estabelecimentos where id = $1",
      [loja],
    );
    expect(rows[0].situacao).toBe("desconectado");
    expect(await estado()).toMatchObject({ resposta: "gerada" });
  });

  it("só publica para estabelecimentos conectados", async () => {
    await gerada();
    await banco.client.query(
      "update estabelecimentos set situacao = 'desconectado' where id = $1",
      [loja],
    );
    expect(await publicar()).toMatchObject({ publicadas: 0 });
    expect(publicacoes).toEqual([]);
  });
});
