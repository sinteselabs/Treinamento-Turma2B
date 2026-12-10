import { describe, expect, it } from "vitest";
import { decidirGeracao } from "../../src/ai/teto";
import { mesDeSaoPaulo } from "../../src/ai/uso";

describe("decisão de gerar ou pausar (03-04)", () => {
  const livre = { custo: 0, tetoAtingido: false };

  it("gera enquanto a estimativa cabe no teto", () => {
    expect(decidirGeracao(livre, 10, 0.5)).toBe("gerar");
    expect(decidirGeracao({ ...livre, custo: 9.5 }, 10, 0.5)).toBe("gerar");
  });

  it("pausa quando a estimativa passaria do teto", () => {
    expect(decidirGeracao({ ...livre, custo: 9.6 }, 10, 0.5)).toBe("pausar");
    expect(decidirGeracao(livre, 0, 0.001)).toBe("pausar");
  });

  it("pausa o resto do mês depois de atingir o teto", () => {
    expect(decidirGeracao({ custo: 1, tetoAtingido: true }, 10, 0.001)).toBe(
      "pausar",
    );
  });
});

describe("virada do mês no fuso de São Paulo (03-04)", () => {
  it("o mês vira à meia-noite de Brasília (03:00 em UTC)", () => {
    expect(mesDeSaoPaulo(new Date("2026-12-01T02:59:59Z"))).toBe("2026-11-01");
    expect(mesDeSaoPaulo(new Date("2026-12-01T03:00:00Z"))).toBe("2026-12-01");
  });

  it("vira o ano", () => {
    expect(mesDeSaoPaulo(new Date("2027-01-01T02:00:00Z"))).toBe("2026-12-01");
    expect(mesDeSaoPaulo(new Date("2027-01-01T03:00:00Z"))).toBe("2027-01-01");
  });

  it("não depende do fuso da máquina", () => {
    expect(mesDeSaoPaulo(new Date("2026-03-31T23:30:00-03:00"))).toBe(
      "2026-03-01",
    );
  });
});
