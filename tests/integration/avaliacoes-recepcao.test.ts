import { randomBytes, randomUUID } from "node:crypto";
import pg from "pg";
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
  PAGINAS_DE_IMPORTACAO_POR_RODADA,
  rodadaDeRecepcao,
} from "../../src/reviews/recepcao";
import { abrirBancoIsolado } from "./banco-isolado";
import { criarCenario } from "./cenario";

let agora = new Date("2026-12-08T12:00:00Z");
const minutosAtras = (m: number) =>
  new Date(agora.getTime() - m * 60_000).toISOString();

describe("recepção periódica de avaliações (02-04)", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let google: ClienteGoogleSimulado;
  let lojas: { id: string; local: string }[];

  const rodada = (
    g: ClienteGoogle = google,
    client: pg.Client = banco.client,
  ) => rodadaDeRecepcao(client, g, () => agora);
  const situacoes = async (loja: string) =>
    Object.fromEntries(
      (
        await banco.client.query(
          `select id_google, situacao from avaliacoes where estabelecimento_id = $1`,
          [loja],
        )
      ).rows.map((r) => [r.id_google, r.situacao]),
    );
  const nova = (id: string, loja = 0, extra = {}) =>
    google.cenario.adicionarAvaliacao(
      { reviewId: id, createTime: minutosAtras(1), ...extra },
      lojas[loja].local,
    );

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
    process.env.MESA10_CHAVE_CREDENCIAL = randomBytes(32).toString("base64");
  });
  afterAll(async () => {
    await banco?.fechar();
  });

  beforeEach(async () => {
    agora = new Date("2026-12-08T12:00:00Z");
    // Começa sem nenhum outro estabelecimento conectado no esquema.
    await banco.client.query(
      "update estabelecimentos set situacao = 'desconectado'",
    );
    google = criarGoogleSimulado({ semDados: true, agora: () => agora });
    lojas = [];
    for (let i = 0; i < 2; i++) {
      const { loja } = await criarCenario(banco.client);
      const local = `accounts/teste/locations/${randomUUID()}`;
      // Importação inicial já feita há 30 minutos.
      await banco.client.query(
        `update estabelecimentos set perfil_google = $2,
                importacao_concluida_em = $3, ultima_atualizacao = $3
          where id = $1`,
        [loja, local, minutosAtras(30)],
      );
      await guardarCredencial(banco.client, loja, TOKEN_DE_RENOVACAO_SIMULADO);
      google.cenario.adicionarAvaliacao(
        { reviewId: `velha-${i}`, createTime: minutosAtras(60 * 24 * 10) },
        local,
      );
      lojas.push({ id: loja, local });
    }
  });

  it("novas entram pendentes; a já respondida pelo dono não; repetidas são ignoradas", async () => {
    nova("n1");
    nova("n2");
    google.cenario.responderComoDono(
      { local: lojas[0].local, avaliacao: "n2" },
      "Obrigado!",
    );
    expect(await rodada()).toMatchObject({ estabelecimentos: 2, novas: 2 });
    expect(await situacoes(lojas[0].id)).toEqual({
      n1: "pendente",
      n2: "respondida",
    });
    const { rows } = await banco.client.query(
      "select ultima_atualizacao from estabelecimentos where id = $1",
      [lojas[0].id],
    );
    expect(rows[0].ultima_atualizacao).toEqual(agora);

    agora = new Date(agora.getTime() + 15 * 60_000);
    expect(await rodada()).toMatchObject({ novas: 0, falhas: 0 });
  });

  it("lê todas as páginas", async () => {
    google.cenario.definirTamanhoDaPagina(2);
    for (let i = 1; i <= 5; i++) nova(`p${i}`, 1);
    expect(await rodada()).toMatchObject({ novas: 5 });
    expect(Object.keys(await situacoes(lojas[1].id))).toHaveLength(5);
  });

  it("pendente que o dono responde no Google sai da fila", async () => {
    nova("n1");
    await rodada();
    google.cenario.responderComoDono(
      { local: lojas[0].local, avaliacao: "n1" },
      "Respondi eu mesmo.",
    );
    agora = new Date(agora.getTime() + 15 * 60_000);
    await rodada();
    expect(await situacoes(lojas[0].id)).toEqual({ n1: "respondida" });
  });

  it("falha em um não impede os outros, e o que faltou é lido na próxima", async () => {
    nova("a1", 0);
    nova("b1", 1);
    const instavel: ClienteGoogle = {
      ...google,
      async listarAvaliacoes(acesso, p) {
        if (p.local === lojas[0].local)
          throw new ErroGoogle("indisponivel", "teste");
        return google.listarAvaliacoes(acesso, p);
      },
    };
    expect(await rodada(instavel)).toMatchObject({ novas: 1, falhas: 1 });
    expect(await situacoes(lojas[0].id)).toEqual({});
    expect(await situacoes(lojas[1].id)).toEqual({ b1: "pendente" });

    agora = new Date(agora.getTime() + 60 * 60_000);
    expect(await rodada()).toMatchObject({ novas: 1, falhas: 0 });
    expect(await situacoes(lojas[0].id)).toEqual({ a1: "pendente" });
  });

  it("credencial revogada desconecta o estabelecimento", async () => {
    google.cenario.revogar();
    expect(await rodada()).toMatchObject({ desconectados: 2 });
    const { rows } = await banco.client.query(
      "select situacao from estabelecimentos where id = any($1)",
      [lojas.map((l) => l.id)],
    );
    expect(rows.map((r) => r.situacao)).toEqual([
      "desconectado",
      "desconectado",
    ]);
    // Desconectado fica fora das próximas rodadas.
    expect(await rodada()).toMatchObject({ estabelecimentos: 0 });
  });

  it("continua a importação inicial que não terminou", async () => {
    await banco.client.query(
      `update estabelecimentos set importacao_concluida_em = null,
              ultima_atualizacao = null where id = $1`,
      [lojas[0].id],
    );
    nova("n1");
    await rodada();
    expect(await situacoes(lojas[0].id)).toEqual({
      "velha-0": "antiga",
      n1: "antiga",
    });
  });

  it("#47: importação longa avança por rodadas sem tomar a vez dos outros", async () => {
    await banco.client.query(
      `update estabelecimentos set importacao_concluida_em = null,
              ultima_atualizacao = null where id = $1`,
      [lojas[0].id],
    );
    google.cenario.definirTamanhoDaPagina(1);
    const total = PAGINAS_DE_IMPORTACAO_POR_RODADA + 2;
    for (let i = 1; i <= total; i++)
      google.cenario.adicionarAvaliacao(
        { reviewId: `h${i}`, createTime: minutosAtras(60 * i) },
        lojas[0].local,
      );
    nova("b1", 1);
    expect(await rodada()).toMatchObject({ novas: 1, falhas: 0 });
    expect(Object.keys(await situacoes(lojas[0].id))).toHaveLength(
      PAGINAS_DE_IMPORTACAO_POR_RODADA,
    );

    agora = new Date(agora.getTime() + 15 * 60_000);
    expect(await rodada()).toMatchObject({ falhas: 0 });
    // As 12 e a velha-0, todas antigas: criadas antes do começo da importação.
    const todas = Object.values(await situacoes(lojas[0].id));
    expect(todas).toHaveLength(total + 1);
    expect(new Set(todas)).toEqual(new Set(["antiga"]));
  });

  it("trava em vigor deixa para a próxima; vencida não prende; ao fim, é solta", async () => {
    nova("t1");
    const travar = (intervalo: string) =>
      banco.client.query(
        `update estabelecimentos set lendo_ate = now() + $2::interval where id = $1`,
        [lojas[0].id, intervalo],
      );
    await travar("1 minute");
    expect(await rodada()).toMatchObject({ ocupados: 1, novas: 0 });
    await travar("-1 second");
    expect(await rodada()).toMatchObject({ ocupados: 0, novas: 1 });
    // Solta: guarda a hora da tentativa, já vencida.
    const { rows } = await banco.client.query(
      "select lendo_ate <= now() as livre from estabelecimentos where id = any($1)",
      [lojas.map((l) => l.id)],
    );
    expect(rows.map((r) => r.livre)).toEqual([true, true]);
  });

  it("criada antes do começo da importação e pulada por ela entra como antiga", async () => {
    await banco.client.query(
      "update estabelecimentos set importacao_iniciada_em = $2 where id = $1",
      [lojas[0].id, minutosAtras(30)],
    );
    // Editada há pouco: a importação, que seguia por páginas, não a viu.
    nova("pulada", 0, {
      createTime: minutosAtras(60 * 24 * 40),
      updateTime: minutosAtras(1),
    });
    nova("n1");
    expect(await rodada()).toMatchObject({ novas: 2 });
    expect(await situacoes(lojas[0].id)).toEqual({
      pulada: "antiga",
      n1: "pendente",
    });
  });

  it("importação revogada na rodada conta como desconectado, não como falha", async () => {
    await banco.client.query(
      "update estabelecimentos set importacao_concluida_em = null where id = $1",
      [lojas[0].id],
    );
    google.cenario.revogar();
    expect(await rodada()).toMatchObject({ desconectados: 2, falhas: 0 });
  });

  it("começa por quem foi tentado há mais tempo, mesmo com importação parada", async () => {
    await banco.client.query(
      `update estabelecimentos set importacao_concluida_em = null,
              ultima_atualizacao = null, lendo_ate = now() - interval '1 second'
        where id = $1`,
      [lojas[0].id],
    );
    await banco.client.query(
      "update estabelecimentos set lendo_ate = now() - interval '1 hour' where id = $1",
      [lojas[1].id],
    );
    const ordem: string[] = [];
    const anotando: ClienteGoogle = {
      ...google,
      async listarAvaliacoes(acesso, p) {
        ordem.push(p.local);
        return google.listarAvaliacoes(acesso, p);
      },
    };
    await rodada(anotando);
    expect(ordem).toEqual([lojas[1].local, lojas[0].local]);
  });

  it("duas rodadas ao mesmo tempo não gravam em dobro", async () => {
    for (let i = 1; i <= 4; i++) nova(`c${i}`, i % 2);
    google.cenario.atrasar(100);
    const { rows } = await banco.client.query("select current_schema() as s");
    const outro = new pg.Client({
      connectionString:
        process.env.DATABASE_URL ??
        "postgresql://mesa10:mesa10_local@127.0.0.1:15432/mesa10",
    });
    await outro.connect();
    try {
      await outro.query(`set search_path to ${rows[0].s}`);
      const [r1, r2] = await Promise.all([rodada(), rodada(google, outro)]);
      expect(r1.novas + r2.novas).toBe(4);
      // Não dá para exigir um "ocupado": como a rodada começa por quem foi tentado há
      // mais tempo, as duas podem pegar os estabelecimentos em ordens opostas e nunca se
      // encontrar. A trava em si tem teste próprio ("trava em vigor...").
    } finally {
      await outro.end();
    }
    const { rows: total } = await banco.client.query(
      "select count(*)::int as n from avaliacoes where estabelecimento_id = any($1)",
      [lojas.map((l) => l.id)],
    );
    expect(total[0].n).toBe(4);
  });
});
