import { describe, expect, it } from "vitest";
import { mesesNoPeriodo, resumir } from "../../src/metrics/metricas";
import { periodoPersonalizado } from "../../src/metrics/periodo";

function periodo(de: string, ate: string) {
  const r = periodoPersonalizado(de, ate);
  if (!r.ok) throw new Error(r.motivo);
  return r.periodo;
}

describe("meses cobertos pelo período", () => {
  it.each([
    ["2026-11-01", "2026-11-30", 1],
    ["2026-12-01", "2026-12-31", 1],
    ["2027-02-01", "2027-02-28", 1],
    ["2026-12-01", "2026-12-11", 11 / 31],
    ["2026-11-16", "2026-12-31", 15 / 30 + 1],
    ["2026-12-31", "2027-01-01", 2 / 31],
    ["2026-09-13", "2026-12-11", 18 / 30 + 2 + 11 / 31],
  ])("de %s a %s", (de, ate, meses) => {
    expect(mesesNoPeriodo(periodo(de, ate))).toBeCloseTo(meses, 10);
  });
});

describe("resumo das métricas", () => {
  it("sem avaliações, tudo é zero", () => {
    const novembro = periodo("2026-11-01", "2026-11-30");
    expect(resumir(novembro, [])).toEqual({
      periodo: novembro,
      total: 0,
      porEstrela: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      respondidas: 0,
      mediaPorDia: 0,
      mediaPorMes: 0,
    });
  });

  it("soma por estrela e calcula as médias", () => {
    const m = resumir(periodo("2026-11-01", "2026-11-30"), [
      { estrelas: 5, total: 40, respondidas: 30 },
      { estrelas: 1, total: 5, respondidas: 2 },
    ]);
    expect(m).toMatchObject({
      total: 45,
      porEstrela: { 1: 5, 2: 0, 3: 0, 4: 0, 5: 40 },
      respondidas: 32,
      mediaPorDia: 1.5,
      mediaPorMes: 45,
    });
  });
});
