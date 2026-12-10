import { describe, expect, it } from "vitest";
import { configuracaoDaIA } from "../../src/ai/configuracao";
import { custoDaChamada, estimarCusto } from "../../src/ai/custo";
import { esperaAposFalhas } from "../../src/ai/geracao";
import { montarPedido } from "../../src/ai/pedido";

const precos = { precoEntradaUsd: 0.1, precoSaidaUsd: 0.5 };

describe("custo de IA a partir dos tokens (03-02)", () => {
  it("soma entrada e saída pelo preço por milhão", () => {
    expect(custoDaChamada(1_000_000, 0, precos)).toBe(0.1);
    expect(custoDaChamada(0, 1_000_000, precos)).toBe(0.5);
    expect(custoDaChamada(300, 80, precos)).toBe(0.00007);
  });

  it("arredonda para cima na sexta casa: nunca subestima", () => {
    expect(custoDaChamada(1, 0, precos)).toBe(0.000001);
    expect(custoDaChamada(0, 0, precos)).toBe(0);
  });

  it("a estimativa reservada cobre o custo real de um pedido comum", () => {
    const config = configuracaoDaIA({});
    const pedido = montarPedido(
      { texto: "Muito bom!", estrelas: 5, instrucaoDoTom: "Seja cordial." },
      config,
    );
    const estimado = estimarCusto(pedido, config);
    const real = custoDaChamada(
      Math.ceil((pedido.sistema.length + pedido.mensagem.length) / 4),
      150,
      config,
    );
    expect(estimado).toBeGreaterThan(real);
  });
});

describe("espera entre tentativas (03-02)", () => {
  it("cresce a cada falha", () => {
    expect([1, 2, 3, 4].map(esperaAposFalhas)).toEqual([
      60_000, 120_000, 240_000, 480_000,
    ]);
  });
});
