// @vitest-environment happy-dom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { dataEHora, numero } from "../../app/painel/formato";
import { lerPeriodo } from "../../app/painel/periodo";
import { VisaoDasMetricas } from "../../app/painel/VisaoDasMetricas";
import { resumir } from "../../src/metrics/metricas";

afterEach(cleanup);

const AGORA = new Date("2026-12-11T15:00:00Z");
const PERIODO = { de: "2026-12-01", ate: "2026-12-11", dias: 11 };

describe("período do endereço", () => {
  it('sem período, ou com um desconhecido, vale "este mês"', () => {
    for (const parametros of [{}, { periodo: "ontem" }])
      expect(lerPeriodo(parametros, AGORA)).toMatchObject({
        escolha: "este-mes",
        periodo: PERIODO,
      });
  });

  it("recorte fixo e personalizado válido", () => {
    expect(lerPeriodo({ periodo: "mes-passado" }, AGORA).periodo).toMatchObject(
      { de: "2026-11-01", ate: "2026-11-30" },
    );
    expect(
      lerPeriodo(
        { periodo: "personalizado", de: "2026-11-05", ate: "2026-11-06" },
        AGORA,
      ).periodo,
    ).toEqual({ de: "2026-11-05", ate: "2026-11-06", dias: 2 });
  });

  it.each([
    ["2026-01-01", "2026-12-01", "90 dias"],
    ["2026-12-02", "2026-12-01", "depois da data final"],
    ["", "2026-12-01", "válidas"],
    ["0000-01-01", "0000-01-02", "válidas"],
    ["9999-12-30", "9999-12-31", "válidas"],
  ])("recusa de %s a %s com o motivo", (de, ate, motivo) => {
    const lido = lerPeriodo({ periodo: "personalizado", de, ate }, AGORA);
    expect(lido.periodo).toBeUndefined();
    expect(lido.erro).toContain(motivo);
    expect(lido).toMatchObject({ escolha: "personalizado", de, ate });
  });
});

describe("escrita de números e horas", () => {
  it("usa vírgula e o horário de São Paulo", () => {
    expect(numero(1 / 3)).toBe("0,33");
    expect(dataEHora(AGORA)).toBe("11/12/2026 às 12:00");
  });
});

describe("visão das métricas", () => {
  it.each([
    ["2026-12-20", "Os aumentos não foram avaliados neste período."],
    ["2026-12-05", "Não houve aumentos nos dias avaliados."],
    ["2026-09-20", "Não houve aumentos no período."],
  ])("avaliado desde %s, diz o que foi calculado", (desde, mensagem) => {
    render(
      <VisaoDasMetricas
        metricas={resumir(PERIODO, [{ estrelas: 5, total: 2, respondidas: 0 }])}
        aumentos={[]}
        avaliadoDesde={desde}
      />,
    );
    expect(screen.getByText(mensagem)).toBeTruthy();
  });

  it("sem avaliações: cartões em zero, tabela e aviso", () => {
    render(
      <VisaoDasMetricas
        metricas={resumir(PERIODO, [])}
        aumentos={[]}
        avaliadoDesde="2026-09-20"
      />,
    );
    const total = screen.getByRole("region", { name: "Total de comentários" });
    expect(within(total).getByText("0")).toBeTruthy();
    expect(
      screen.getByText("Não houve avaliações ou aumentos no período."),
    ).toBeTruthy();
    expect(document.querySelectorAll("tbody tr")).toHaveLength(5);
  });

  it("aumentos trazem o tipo escrito, as datas e a quantidade", () => {
    render(
      <VisaoDasMetricas
        avaliadoDesde="2026-09-20"
        metricas={resumir(PERIODO, [{ estrelas: 5, total: 9, respondidas: 3 }])}
        aumentos={[
          { tipo: "positivas", de: "2026-12-03", ate: "2026-12-04", aMais: 6 },
          { tipo: "negativas", de: "2026-12-09", ate: "2026-12-09", aMais: 3 },
        ]}
      />,
    );
    const itens = screen.getAllByRole("listitem").map((i) => i.textContent);
    expect(itens).toEqual([
      "★ Positivode 03/12 a 04/12+6 avaliações",
      "! Negativoem 09/12+3 avaliações",
    ]);
  });
});
