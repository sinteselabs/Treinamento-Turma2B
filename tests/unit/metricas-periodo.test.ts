import { describe, expect, it } from "vitest";
import {
  diaEmSaoPaulo,
  ehRecorte,
  periodoFixo,
  periodoPersonalizado,
  RECORTES,
} from "../../src/metrics/periodo";

// Meio-dia em São Paulo (UTC-3): longe da virada do dia.
const meioDia = (dia: string) => new Date(`${dia}T15:00:00Z`);

describe("recortes fixos", () => {
  it.each([
    ["este-mes", "2026-12-01", "2026-12-11", 11],
    ["mes-passado", "2026-11-01", "2026-11-30", 30],
    ["dois-meses-atras", "2026-10-01", "2026-10-31", 31],
    ["total", "2026-09-13", "2026-12-11", 90],
  ] as const)("%s em 11 de dezembro", (recorte, de, ate, dias) => {
    expect(periodoFixo(recorte, meioDia("2026-12-11"))).toEqual({
      de,
      ate,
      dias,
    });
  });

  it("volta de ano em janeiro", () => {
    const agora = meioDia("2027-01-01");
    expect(periodoFixo("este-mes", agora)).toEqual({
      de: "2027-01-01",
      ate: "2027-01-01",
      dias: 1,
    });
    expect(periodoFixo("mes-passado", agora)).toMatchObject({
      de: "2026-12-01",
      ate: "2026-12-31",
    });
    expect(periodoFixo("dois-meses-atras", agora)).toMatchObject({
      de: "2026-11-01",
      ate: "2026-11-30",
    });
  });

  it("acerta o fim de fevereiro, comum e bissexto", () => {
    expect(periodoFixo("mes-passado", meioDia("2027-03-31"))).toEqual({
      de: "2027-02-01",
      ate: "2027-02-28",
      dias: 28,
    });
    expect(periodoFixo("dois-meses-atras", meioDia("2028-04-30"))).toEqual({
      de: "2028-02-01",
      ate: "2028-02-29",
      dias: 29,
    });
  });

  it("usa o dia de São Paulo, não o de UTC", () => {
    // 02:59 UTC do dia 1 ainda é 23:59 do dia anterior em São Paulo.
    const antes = new Date("2026-12-01T02:59:59Z");
    const depois = new Date("2026-12-01T03:00:00Z");
    expect(diaEmSaoPaulo(antes)).toBe("2026-11-30");
    expect(periodoFixo("este-mes", antes)).toMatchObject({
      de: "2026-11-01",
      ate: "2026-11-30",
    });
    expect(periodoFixo("este-mes", depois)).toMatchObject({
      de: "2026-12-01",
      ate: "2026-12-01",
    });
    expect(periodoFixo("total", antes).ate).toBe("2026-11-30");
  });

  it("reconhece só os recortes que existem", () => {
    expect(RECORTES.every(ehRecorte)).toBe(true);
    expect(ehRecorte("ano-passado")).toBe(false);
    expect(ehRecorte("toString")).toBe(false);
  });
});

describe("recorte personalizado", () => {
  it("aceita um dia só", () => {
    expect(periodoPersonalizado("2026-12-11", "2026-12-11")).toEqual({
      ok: true,
      periodo: { de: "2026-12-11", ate: "2026-12-11", dias: 1 },
    });
  });

  it("aceita 90 dias e recusa 91", () => {
    expect(periodoPersonalizado("2026-09-13", "2026-12-11")).toMatchObject({
      ok: true,
      periodo: { dias: 90 },
    });
    expect(periodoPersonalizado("2026-09-12", "2026-12-11")).toEqual({
      ok: false,
      motivo: "maior-que-90-dias",
      mensagem: "O período não pode passar de 90 dias.",
    });
  });

  it("recusa a data inicial depois da final", () => {
    expect(periodoPersonalizado("2026-12-12", "2026-12-11")).toEqual({
      ok: false,
      motivo: "inicio-depois-do-fim",
      mensagem: "A data inicial não pode ser depois da data final.",
    });
  });

  it.each(["", "11/12/2026", "2026-02-30", "2026-13-01", "2026-1-1"])(
    "recusa a data inválida %j, no começo ou no fim",
    (ruim) => {
      const recusa = { ok: false, motivo: "data-invalida" };
      expect(periodoPersonalizado(ruim, "2026-12-11")).toMatchObject(recusa);
      expect(periodoPersonalizado("2026-12-11", ruim)).toMatchObject(recusa);
    },
  );
});

describe("anos fora do que o banco calcula", () => {
  it.each(["0000-01-01", "0001-01-01", "9999-12-31"])("recusa %s", (dia) => {
    expect(periodoPersonalizado(dia, dia)).toMatchObject({
      ok: false,
      motivo: "data-invalida",
    });
  });
});
