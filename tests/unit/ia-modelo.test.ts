import { describe, expect, it } from "vitest";
import { criarModeloAnthropic } from "../../src/ai/anthropic";
import { configuracaoDaIA } from "../../src/ai/configuracao";
import { modeloDeIA, tipoDeModelo } from "../../src/ai/escolher";
import { ErroDoModelo } from "../../src/ai/modelo";
import { montarPedido } from "../../src/ai/pedido";
import { criarModeloSimulado } from "../../src/ai/simulado";

const pedido = montarPedido(
  { texto: "Muito bom!", estrelas: 5, instrucaoDoTom: "Seja cordial." },
  configuracaoDaIA({}),
);

/** Um fetch que responde como a API e guarda o que recebeu; nada sai da máquina. */
function fetchFalso(status = 200, stop = "end_turn") {
  const chamadas: { url: string; corpo: Record<string, unknown> }[] = [];
  const fn = (async (url: string | URL | Request, init?: RequestInit) => {
    chamadas.push({ url: String(url), corpo: JSON.parse(String(init?.body)) });
    const corpo =
      status === 200
        ? {
            id: "msg_1",
            type: "message",
            role: "assistant",
            model: "claude-haiku-5-5",
            content: [{ type: "text", text: "Olá, [nome]! Obrigado." }],
            stop_reason: stop,
            usage: { input_tokens: 120, output_tokens: 15 },
          }
        : { type: "error", error: { type: "x", message: "chave sk-ant-123" } };
    return new Response(JSON.stringify(corpo), {
      status,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;
  return { fn, chamadas };
}

describe("Claude pela API (03-02, D-004)", () => {
  it("manda o modelo configurado, o sistema e a avaliação; lê texto e tokens", async () => {
    const f = fetchFalso();
    const r = await criarModeloAnthropic("chave-de-teste", {
      fetch: f.fn,
    }).gerar(pedido, { tempoLimiteMs: 1000 });
    expect(r).toEqual({
      texto: "Olá, [nome]! Obrigado.",
      tokensEntrada: 120,
      tokensSaida: 15,
    });
    expect(f.chamadas[0].url).toMatch(/\/v1\/messages$/);
    expect(f.chamadas[0].corpo).toEqual({
      model: "claude-haiku-5-5",
      max_tokens: 400,
      system: pedido.sistema,
      messages: [{ role: "user", content: pedido.mensagem }],
    });
  });

  it("resposta cortada pelo limite de tokens volta vazia (a conferência reprova)", async () => {
    const f = fetchFalso(200, "max_tokens");
    const r = await criarModeloAnthropic("k", { fetch: f.fn }).gerar(pedido, {
      tempoLimiteMs: 1000,
    });
    expect(r.texto).toBe("");
  });

  it.each([
    [529, "indisponivel"],
    [429, "indisponivel"],
    [401, "recusado"],
    [400, "recusado"],
  ])("HTTP %i vira %s, sem o corpo do erro", async (status, tipo) => {
    const f = fetchFalso(status);
    const erro = await criarModeloAnthropic("k", { fetch: f.fn })
      .gerar(pedido, { tempoLimiteMs: 1000 })
      .catch((e) => e);
    expect(erro).toBeInstanceOf(ErroDoModelo);
    expect(erro.tipo).toBe(tipo);
    expect(erro.message).not.toContain("sk-ant");
  });
});

describe("modelo simulado", () => {
  it("responde em português com [nome] e guarda o pedido", async () => {
    const m = criarModeloSimulado();
    const r = await m.gerar(pedido, { tempoLimiteMs: 1000 });
    expect(r.texto).toMatch(/^Olá, \[nome\]! Muito obrigado/);
    expect(r.tokensEntrada).toBeGreaterThan(0);
    expect(m.cenario.pedidos).toEqual([pedido]);
  });

  it("passa do tempo limite: demora", async () => {
    const m = criarModeloSimulado();
    m.cenario.atrasar(50);
    await expect(m.gerar(pedido, { tempoLimiteMs: 10 })).rejects.toMatchObject({
      tipo: "demora",
    });
  });
});

describe("escolha do modelo", () => {
  it("simulado sem chave fora de produção; real com a chave", () => {
    expect(tipoDeModelo({ NODE_ENV: "development" })).toBe("simulado");
    expect(tipoDeModelo({ ANTHROPIC_API_KEY: "k" })).toBe("real");
    expect(
      tipoDeModelo({ MESA10_IA: "simulado", ANTHROPIC_API_KEY: "k" }),
    ).toBe("simulado");
  });

  it("em produção, recusa o simulado e exige a chave", () => {
    expect(() =>
      tipoDeModelo({ MESA10_IA: "simulado", VERCEL_ENV: "production" }),
    ).toThrow(/produção/);
    expect(() => modeloDeIA({ NODE_ENV: "production" })).toThrow(
      /ANTHROPIC_API_KEY/,
    );
    expect(() => modeloDeIA({ MESA10_IA: "real" })).toThrow(
      /ANTHROPIC_API_KEY/,
    );
  });
});
