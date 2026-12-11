// Períodos de aumento drástico (04-02, T-011), sobre séries de exemplo.
import { describe, expect, it, vi } from "vitest";
import { AcessoNegado } from "../../src/access/exigirAcesso";
import {
  calcularAumentos,
  encontrarAumentos,
  somarDias,
  type ContagemDiaria,
} from "../../src/metrics/aumentos";
import type { Estrelas } from "../../src/metrics/metricas";
import { periodoPersonalizado } from "../../src/metrics/periodo";

const INICIO = "2026-11-01";

function periodo(de: string, ate: string) {
  const r = periodoPersonalizado(de, ate);
  if (!r.ok) throw new Error(r.motivo);
  return r.periodo;
}

const NOVEMBRO = periodo("2026-11-01", "2026-11-30");

/** `totais[i]` avaliações no dia `primeiro + i`. */
const serie = (
  primeiro: string,
  totais: number[],
  estrelas: Estrelas = 5,
): ContagemDiaria[] =>
  totais.map((total, i) => ({
    dia: somarDias(primeiro, i),
    estrelas,
    total,
  }));

const buscar = (contagens: ContagemDiaria[], p = NOVEMBRO) =>
  encontrarAumentos(p, contagens, INICIO);

// Uma semana de uma avaliação por dia (média 1), de 01 a 07/11.
const base = serie(INICIO, [1, 1, 1, 1, 1, 1, 1]);

describe("aumentos drásticos", () => {
  it("sem aumento, a lista vem vazia", () => {
    expect(buscar(serie(INICIO, Array(30).fill(4)))).toEqual([]);
    expect(buscar([])).toEqual([]);
  });

  it("um pico de um dia, com o quanto veio a mais", () => {
    expect(buscar([...base, ...serie("2026-11-08", [6, 1])])).toEqual([
      { tipo: "positivas", de: "2026-11-08", ate: "2026-11-08", aMais: 5 },
    ]);
  });

  it("dias seguidos viram um período, medido pela média anterior a ele", () => {
    expect(buscar([...base, ...serie("2026-11-08", [5, 6, 1])])).toEqual([
      { tipo: "positivas", de: "2026-11-08", ate: "2026-11-09", aMais: 9 },
    ]);
  });

  it("um dia normal no meio separa dois períodos", () => {
    const dias = buscar([...base, ...serie("2026-11-08", [5, 0, 5])]);
    expect(dias.map((a) => a.de)).toEqual(["2026-11-08", "2026-11-10"]);
  });

  it.each([
    ["o dobro exato da média conta", 2, 4, 1],
    ["menos que o dobro não conta", 2, 3, 0],
    ["três avaliações sem histórico de nenhuma contam", 0, 3, 1],
    ["abaixo do mínimo não conta", 0, 2, 0],
  ])("%s", (_, porDia, noDia, quantos) => {
    const antes = serie(INICIO, Array(7).fill(porDia));
    const pico = serie("2026-11-08", [noDia]);
    expect(buscar([...antes, ...pico])).toHaveLength(quantos);
  });

  it("positivas e negativas são separadas e três estrelas não conta", () => {
    const contagens = [
      ...serie("2026-11-10", [2], 4),
      ...serie("2026-11-10", [2], 5),
      ...serie("2026-11-10", [2], 1),
      ...serie("2026-11-10", [1], 2),
      ...serie("2026-11-20", [9], 3),
    ];
    expect(buscar(contagens)).toEqual([
      { tipo: "positivas", de: "2026-11-10", ate: "2026-11-10", aMais: 4 },
      { tipo: "negativas", de: "2026-11-10", ate: "2026-11-10", aMais: 3 },
    ]);
  });

  it("não avalia dia sem sete dias de dados antes dele", () => {
    expect(buscar(serie("2026-11-07", [9]))).toEqual([]);
    expect(buscar(serie("2026-11-08", [9]))).toHaveLength(1);
    const curto = periodo("2026-11-01", "2026-11-05");
    expect(buscar(serie("2026-11-03", [9]), curto)).toEqual([]);
  });

  it("usa os dias antes do período na média, sem listá-los", () => {
    const contagens = [
      ...serie("2026-11-08", [9]),
      ...serie("2026-11-15", [4]),
      ...serie("2026-11-16", [3]),
    ];
    const quinzena = periodo("2026-11-15", "2026-11-30");
    // 15/11 tem a média 9/7 dos dias 08 a 14; 08/11 fica fora do período.
    expect(buscar(contagens, quinzena)).toEqual([
      { tipo: "positivas", de: "2026-11-15", ate: "2026-11-16", aMais: 4 },
    ]);
  });
});

describe("aumentos de um estabelecimento", () => {
  const usuario = "11111111-1111-4111-8111-111111111111";
  const loja = "22222222-2222-4222-8222-222222222222";
  const agora = new Date("2026-12-11T15:00:00Z");
  const bancoCom = (...linhas: object[][]) => {
    const query = vi.fn();
    for (const rows of linhas) query.mockResolvedValueOnce({ rows });
    return { query };
  };

  it("recusa quem não tem acesso, sem ler avaliações", async () => {
    const banco = bancoCom([]);
    await expect(
      calcularAumentos(banco, usuario, loja, NOVEMBRO, agora),
    ).rejects.toThrow(AcessoNegado);
    expect(banco.query).toHaveBeenCalledTimes(1);
  });

  it("busca a semana anterior e ignora o começo dos 90 dias", async () => {
    // "Total" em 11/12 começa em 13/09: o primeiro dia avaliado é 20/09.
    const banco = bancoCom(
      [{ papel: "convidado" }],
      serie("2026-09-19", [9, 0, 0, 0, 0, 0, 0, 0, 0, 9]),
    );
    const p = periodo("2026-09-13", "2026-10-01");
    const aumentos = await calcularAumentos(banco, usuario, loja, p, agora);
    expect(aumentos.map((a) => a.de)).toEqual(["2026-09-28"]);
    expect(banco.query.mock.calls[1][1]).toEqual([
      loja,
      "2026-09-06",
      "2026-10-01",
      "America/Sao_Paulo",
    ]);
  });
});
