import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { guardarCredencial } from "../../src/data/credenciais";
import type { ClienteGoogle } from "../../src/google/cliente";
import { ErroGoogle } from "../../src/google/erros";
import {
  criarGoogleSimulado,
  TOKEN_DE_RENOVACAO_SIMULADO,
  type ClienteGoogleSimulado,
} from "../../src/google/simulado";
import {
  importarAvaliacoesIniciais,
  importarSemFalhar,
} from "../../src/reviews/importacao";
import { abrirBancoIsolado } from "./banco-isolado";
import { criarCenario } from "./cenario";

const AGORA = new Date("2026-12-08T12:00:00Z");
const diasAtras = (d: number) =>
  new Date(AGORA.getTime() - d * 86_400_000).toISOString();

describe("importação inicial de avaliações (02-03)", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let google: ClienteGoogleSimulado;
  let loja: string;
  let local: string;

  const importar = (g: ClienteGoogle = google, paginas?: number) =>
    importarAvaliacoesIniciais(banco.client, g, loja, () => AGORA, paginas);
  const linhas = async () =>
    (
      await banco.client.query(
        `select id_google, situacao, respondida_pelo_dono from avaliacoes
          where estabelecimento_id = $1 order by id_google`,
        [loja],
      )
    ).rows;
  const estabelecimento = async () =>
    (
      await banco.client.query(
        `select situacao, ultima_atualizacao, importacao_concluida_em,
                importacao_diferenca, importacao_pagina from estabelecimentos
          where id = $1`,
        [loja],
      )
    ).rows[0];

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
    process.env.MESA10_CHAVE_CREDENCIAL = randomBytes(32).toString("base64");
  });
  afterAll(async () => {
    await banco?.fechar();
  });

  beforeEach(async () => {
    ({ loja } = await criarCenario(banco.client));
    local = `accounts/teste/locations/${randomUUID()}`;
    await banco.client.query(
      "update estabelecimentos set perfil_google = $2 where id = $1",
      [loja, local],
    );
    await guardarCredencial(banco.client, loja, TOKEN_DE_RENOVACAO_SIMULADO);
    google = criarGoogleSimulado({ semDados: true, agora: () => AGORA });
    google.cenario.definirTamanhoDaPagina(2);
    for (let i = 1; i <= 5; i++)
      google.cenario.adicionarAvaliacao(
        { reviewId: `r${i}`, createTime: diasAtras(i * 10) },
        local,
      );
    google.cenario.responderComoDono({ local, avaliacao: "r2" }, "Obrigado!");
  });

  it("traz várias páginas como antigas, com a resposta do dono e a hora", async () => {
    // Fora do período: criada há 100 dias, mesmo editada ontem.
    google.cenario.adicionarAvaliacao(
      { reviewId: "velha", createTime: diasAtras(100) },
      local,
    );
    google.cenario.adicionarAvaliacao(
      {
        reviewId: "velha-editada",
        createTime: diasAtras(100),
        updateTime: diasAtras(1),
      },
      local,
    );
    // Fora do período e sem nota: descartada, mas não conta como diferença.
    google.cenario.adicionarAvaliacao(
      {
        reviewId: "velha-sem-nota",
        starRating: "STAR_RATING_UNSPECIFIED",
        createTime: diasAtras(100),
        updateTime: diasAtras(1),
      },
      local,
    );
    expect(await importar()).toEqual({
      ok: true,
      jaConcluida: false,
      importadas: 5,
      diferenca: 0,
    });
    const guardadas = await linhas();
    expect(guardadas.map((l) => l.id_google)).toEqual([
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
    ]);
    expect(guardadas.every((l) => l.situacao === "antiga")).toBe(true);
    expect(
      guardadas.filter((l) => l.respondida_pelo_dono).map((l) => l.id_google),
    ).toEqual(["r2"]);
    expect(await estabelecimento()).toMatchObject({
      ultima_atualizacao: AGORA,
      importacao_concluida_em: AGORA,
      importacao_diferenca: 0,
    });
  });

  it("importar duas vezes não duplica", async () => {
    await importar();
    expect(await importar()).toMatchObject({ ok: true, jaConcluida: true });
    await banco.client.query(
      "update estabelecimentos set importacao_concluida_em = null where id = $1",
      [loja],
    );
    expect(await importar()).toMatchObject({ ok: true, importadas: 0 });
    expect(await linhas()).toHaveLength(5);
  });

  it("falha no meio deixa o que entrou e continua depois sem duplicar", async () => {
    let chamadas = 0;
    const instavel: ClienteGoogle = {
      ...google,
      async listarAvaliacoes(acesso, p) {
        if (++chamadas === 2) throw new ErroGoogle("indisponivel", "teste");
        return google.listarAvaliacoes(acesso, p);
      },
    };
    expect(await importar(instavel)).toEqual({
      ok: false,
      motivo: "indisponivel",
      importadas: 2,
    });
    expect(await linhas()).toHaveLength(2);
    expect(await estabelecimento()).toMatchObject({
      situacao: "conectado",
      importacao_concluida_em: null,
      ultima_atualizacao: null,
    });

    expect(await importar()).toMatchObject({ ok: true, importadas: 3 });
    expect(await linhas()).toHaveLength(5);
  });

  it("#47: para no limite de páginas e retoma de onde parou, sem pedir de novo", async () => {
    const pedidas: (string | undefined)[] = [];
    const contando: ClienteGoogle = {
      ...google,
      async listarAvaliacoes(acesso, p) {
        pedidas.push(p.pagina);
        return google.listarAvaliacoes(acesso, p);
      },
    };
    const pausada = { ok: false, motivo: "pausada", importadas: 2 };
    expect(await importar(contando, 1)).toEqual(pausada);
    expect(await estabelecimento()).toMatchObject({
      importacao_concluida_em: null,
      importacao_pagina: "2",
    });
    expect(await importar(contando, 1)).toEqual(pausada);
    expect(await importar(contando, 1)).toMatchObject({
      ok: true,
      importadas: 1,
      diferenca: 0,
    });
    expect(pedidas).toEqual([undefined, "2", "4"]);
    expect(await linhas()).toHaveLength(5);
    expect(await estabelecimento()).toMatchObject({
      importacao_concluida_em: AGORA,
      importacao_pagina: null,
    });
  });

  it("retomada semanas depois não guarda o que passou de 90 dias", async () => {
    await importar(google, 1);
    const depois = new Date(AGORA.getTime() + 65 * 86_400_000);
    await importarAvaliacoesIniciais(banco.client, google, loja, () => depois);
    // r1 e r2 (10 e 20 dias) da primeira página; r3 a r5 já têm mais de 90 dias.
    expect((await linhas()).map((l) => l.id_google)).toEqual(["r1", "r2"]);
  });

  it("#47: página recusada pelo Google faz a próxima recomeçar do início", async () => {
    await importar(google, 1);
    const recusa: ClienteGoogle = {
      ...google,
      async listarAvaliacoes(acesso, p) {
        if (p.pagina)
          throw new ErroGoogle("inesperado", "400 INVALID_ARGUMENT");
        return google.listarAvaliacoes(acesso, p);
      },
    };
    expect(await importar(recusa)).toMatchObject({ motivo: "inesperado" });
    expect(await estabelecimento()).toMatchObject({ importacao_pagina: null });
    expect(await importar()).toMatchObject({ ok: true, diferenca: 0 });
    expect(await linhas()).toHaveLength(5);
  });

  it("#47: criada depois do começo da importação entra como nova", async () => {
    google.cenario.adicionarAvaliacao(
      {
        reviewId: "depois",
        createTime: new Date(AGORA.getTime() + 60_000).toISOString(),
      },
      local,
    );
    await importar();
    expect((await linhas()).find((l) => l.id_google === "depois")).toEqual({
      id_google: "depois",
      situacao: "pendente",
      respondida_pelo_dono: false,
    });
  });

  it("depois do registro, respeita a trava da recepção e a solta ao terminar", async () => {
    const depoisDoRegistro = () =>
      importarSemFalhar(
        () => banco.client,
        () => google,
        loja,
      );
    await banco.client.query(
      "update estabelecimentos set lendo_ate = now() + interval '1 minute' where id = $1",
      [loja],
    );
    await depoisDoRegistro();
    expect(await linhas()).toHaveLength(0);

    await banco.client.query(
      "update estabelecimentos set lendo_ate = null where id = $1",
      [loja],
    );
    await depoisDoRegistro();
    expect(await linhas()).toHaveLength(5);
    const { rows } = await banco.client.query(
      "select lendo_ate <= now() as livre from estabelecimentos where id = $1",
      [loja],
    );
    expect(rows[0].livre).toBe(true);
  });

  it("registra a diferença quando o Google lista avaliação que não é guardada", async () => {
    google.cenario.adicionarAvaliacao(
      {
        reviewId: "sem-nota",
        starRating: "STAR_RATING_UNSPECIFIED",
        createTime: diasAtras(3),
      },
      local,
    );
    expect(await importar()).toMatchObject({
      ok: true,
      importadas: 5,
      diferenca: 1,
    });
    expect(await estabelecimento()).toMatchObject({ importacao_diferenca: 1 });
  });

  it("credencial revogada desconecta e não conclui", async () => {
    google.cenario.revogar();
    expect(await importar()).toMatchObject({
      ok: false,
      motivo: "credencial-revogada",
    });
    expect(await estabelecimento()).toMatchObject({
      situacao: "desconectado",
      importacao_concluida_em: null,
    });
  });

  it("sem credencial guardada não chama o Google", async () => {
    await banco.client.query(
      "delete from credenciais_google where estabelecimento_id = $1",
      [loja],
    );
    expect(await importar()).toMatchObject({
      ok: false,
      motivo: "sem-credencial",
    });
  });
});
