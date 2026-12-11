// Métricas sobre uma carga conhecida (04-01, T-010). "Hoje" é 11/12/2026 em São Paulo.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AcessoNegado } from "../../src/access/exigirAcesso";
import { calcularMetricas } from "../../src/metrics/metricas";
import { periodoFixo, type Recorte } from "../../src/metrics/periodo";
import { abrirBancoIsolado } from "./banco-isolado";
import { criarCenario, type Cenario } from "./cenario";

const AGORA = new Date("2026-12-11T15:00:00Z");

// data, estrelas, situação, respondida pelo dono
const CARGA: [string, number, string, boolean][] = [
  // Um segundo antes dos 90 dias do "total" (13/09 a 11/12): fica de fora.
  ["2026-09-13T02:59:59Z", 1, "antiga", false],
  ["2026-09-13T03:00:00Z", 1, "antiga", false],
  // Virada de outubro para novembro em São Paulo.
  ["2026-11-01T02:59:59Z", 2, "antiga", true],
  ["2026-11-01T03:00:00Z", 3, "antiga", false],
  // Virada de novembro para dezembro.
  ["2026-12-01T02:59:59Z", 4, "respondida", false],
  ["2026-12-01T03:00:00Z", 5, "respondida", false],
  ["2026-12-05T12:00:00Z", 5, "pendente", false],
  ["2026-12-11T12:00:00Z", 4, "respondida", true],
  // Já é o dia 12 em São Paulo: fora de qualquer recorte de hoje.
  ["2026-12-12T03:00:00Z", 5, "pendente", false],
];

describe("métricas sobre uma carga conhecida", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let a: Cenario;
  let b: Cenario;

  const calcular = (recorte: Recorte, usuario = a.dono, loja = a.loja) =>
    calcularMetricas(banco.client, usuario, loja, periodoFixo(recorte, AGORA));

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
    a = await criarCenario(banco.client);
    b = await criarCenario(banco.client);
    for (const [i, [data, estrelas, situacao, dono]] of CARGA.entries()) {
      await banco.client.query(
        `insert into avaliacoes (estabelecimento_id, id_google, estrelas, data,
                                 situacao, respondida_pelo_dono)
         values ($1, $2, $3, $4, $5, $6)`,
        [a.loja, `g-${i}`, estrelas, data, situacao, dono],
      );
    }
    // Uma avaliação da outra loja, dentro de todos os recortes de dezembro.
    await banco.client.query(
      `insert into avaliacoes (estabelecimento_id, id_google, estrelas, data)
       values ($1, 'g-b', 2, '2026-12-05T12:00:00Z')`,
      [b.loja],
    );
  });

  afterAll(async () => {
    await banco?.fechar();
  });

  it.each([
    ["este-mes", 3, [0, 0, 0, 1, 2], 2, 11],
    ["mes-passado", 2, [0, 0, 1, 1, 0], 1, 30],
    ["dois-meses-atras", 1, [0, 1, 0, 0, 0], 1, 31],
    ["total", 7, [1, 1, 1, 2, 2], 4, 90],
  ] as const)("%s", async (recorte, total, estrelas, respondidas, dias) => {
    const m = await calcular(recorte);
    expect(m.total).toBe(total);
    expect(Object.values(m.porEstrela)).toEqual(estrelas);
    expect(m.respondidas).toBe(respondidas);
    expect(m.mediaPorDia).toBeCloseTo(total / dias, 10);
  });

  it("a média por mês de um mês fechado é o total dele", async () => {
    expect((await calcular("mes-passado")).mediaPorMes).toBe(2);
  });

  it("sem avaliações no período, tudo é zero", async () => {
    const m = await calcular("mes-passado", b.dono, b.loja);
    expect(m).toMatchObject({
      total: 0,
      respondidas: 0,
      mediaPorDia: 0,
      mediaPorMes: 0,
    });
  });

  it("o convidado lê o mesmo que o root", async () => {
    expect(await calcular("total", a.convidado)).toEqual(
      await calcular("total"),
    );
  });

  it("cada loja só conta as próprias avaliações", async () => {
    const m = await calcular("total", b.dono, b.loja);
    expect(m.total).toBe(1);
    expect(m.porEstrela[2]).toBe(1);
  });

  it("recusa quem não tem acesso à loja", async () => {
    await expect(calcular("total", a.estranho)).rejects.toThrow(AcessoNegado);
    await expect(calcular("total", b.dono, a.loja)).rejects.toThrow(
      AcessoNegado,
    );
  });
});
