import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { configuracaoDaIA } from "../../src/ai/configuracao";
import { rodadaDeRespostas } from "../../src/ai/rodada";
import {
  criarModeloSimulado,
  type ModeloSimulado,
} from "../../src/ai/simulado";
import { guardarCredencial } from "../../src/data/credenciais";
import {
  criarGoogleSimulado,
  TOKEN_DE_RENOVACAO_SIMULADO,
  type ClienteGoogleSimulado,
} from "../../src/google/simulado";
import { rodadaDeRecepcao } from "../../src/reviews/recepcao";
import { abrirBancoIsolado } from "./banco-isolado";
import { lojaComTom } from "./ia-cenario";

let agora = new Date("2026-12-08T12:00:00Z");

describe("UC-02 com Google e modelo simulados (03-02, 03-03, T-006)", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let google: ClienteGoogleSimulado;
  let modelo: ModeloSimulado;
  let local: string;

  const rodada = async (config = configuracaoDaIA({})) => {
    await rodadaDeRecepcao(banco.client, google, () => agora);
    return rodadaDeRespostas(banco.client, modelo, google, config, () => agora);
  };
  const doGoogle = async (avaliacao: string) => {
    const { acesso } = await google.renovarAcesso(TOKEN_DE_RENOVACAO_SIMULADO);
    return (await google.lerResposta(acesso, { local, avaliacao }))?.texto;
  };

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
    process.env.MESA10_CHAVE_CREDENCIAL = randomBytes(32).toString("base64");
  });
  afterAll(async () => {
    await banco?.fechar();
  });
  beforeEach(async () => {
    agora = new Date("2026-12-08T12:00:00Z");
    await banco.client.query(
      "update estabelecimentos set situacao = 'desconectado'",
    );
    google = criarGoogleSimulado({ semDados: true, agora: () => agora });
    modelo = criarModeloSimulado();
    const { loja } = await lojaComTom(banco.client);
    local = `accounts/teste/locations/${randomUUID()}`;
    await banco.client.query(
      `update estabelecimentos set perfil_google = $2,
              importacao_concluida_em = $3, ultima_atualizacao = $3
        where id = $1`,
      [loja, local, new Date(agora.getTime() - 30 * 60_000)],
    );
    await guardarCredencial(banco.client, loja, TOKEN_DE_RENOVACAO_SIMULADO);
  });

  const nova = (id: string, nome: string) =>
    google.cenario.adicionarAvaliacao(
      {
        reviewId: id,
        reviewer: { displayName: nome },
        starRating: "FIVE",
        comment: "Adorei o atendimento.",
        createTime: new Date(agora.getTime() - 60_000).toISOString(),
      },
      local,
    );

  it("uma avaliação nova vira resposta publicada e conta como respondida", async () => {
    nova("n1", "Bruna Castro");
    expect(await rodada()).toMatchObject({ geradas: 1, publicadas: 1 });
    expect(await doGoogle("n1")).toMatch(/^Olá, Bruna! Muito obrigado/);
    const { rows } = await banco.client.query(
      `select a.situacao, r.situacao as resposta from avaliacoes a
         join respostas r on r.avaliacao_id = a.id where a.id_google = 'n1'`,
    );
    expect(rows).toEqual([{ situacao: "respondida", resposta: "publicada" }]);
    // O nome nunca foi ao modelo.
    expect(JSON.stringify(modelo.cenario.pedidos)).not.toMatch(/Bruna|Castro/);
    // A rodada seguinte não gera nem publica de novo.
    agora = new Date(agora.getTime() + 15 * 60_000);
    expect(await rodada()).toMatchObject({ geradas: 0, publicadas: 0 });
    expect(modelo.cenario.pedidos).toHaveLength(1);
  });

  const marcas = async (id: string) =>
    (
      await banco.client.query(
        `select a.situacao, a.respondida_pelo_dono as dono, r.situacao as resposta
           from avaliacoes a join respostas r on r.avaliacao_id = a.id
          where a.id_google = $1`,
        [id],
      )
    ).rows[0];

  it("a recepção relê a avaliação publicada pela IA e não a marca como do dono", async () => {
    nova("n3", "Davi Lima");
    await rodada();
    // A recepção seguinte, dentro da margem, vê no Google a resposta que a IA publicou.
    await rodadaDeRecepcao(banco.client, google, () => agora);
    expect(await marcas("n3")).toEqual({
      situacao: "respondida",
      dono: false,
      resposta: "publicada",
    });
  });

  it("publicada no Google mas não gravada: a recepção não toma pelo dono e a publicação grava", async () => {
    nova("n4", "Eva Ramos");
    await rodadaDeRecepcao(banco.client, google, () => agora);
    const publicar = google.publicarResposta.bind(google);
    google.publicarResposta = async (a, p) => {
      await publicar(a, p);
      throw new Error("caiu antes de gravar");
    };
    await rodadaDeRespostas(banco.client, modelo, google, configuracaoDaIA({}));
    google.publicarResposta = publicar;
    await rodadaDeRecepcao(banco.client, google, () => agora);
    expect(await marcas("n4")).toEqual({
      situacao: "pendente",
      dono: false,
      resposta: "gerada",
    });
    expect(await rodada()).toMatchObject({ publicadas: 1 });
    expect(await marcas("n4")).toEqual({
      situacao: "respondida",
      dono: false,
      resposta: "publicada",
    });
  });

  it("no teto, a rodada pausa e nada é publicado", async () => {
    nova("n2", "Caio");
    const r = await rodada(
      configuracaoDaIA({ MESA10_IA_TETO_MENSAL_USD: "0" }),
    );
    expect(r).toMatchObject({
      pausadaPeloTeto: true,
      geradas: 0,
      publicadas: 0,
    });
    expect(await doGoogle("n2")).toBeUndefined();
    expect(modelo.cenario.pedidos).toEqual([]);
  });
});
