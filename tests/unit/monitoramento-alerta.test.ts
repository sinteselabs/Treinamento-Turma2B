// Alertas para a equipe (05-03b, #28): sempre no log, limpos; com webhook, também no chat.
// Um webhook que falha ou demora não derruba quem chamou.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { alertarEquipe } from "../../src/ai/registro";
import { enviarAlerta, tipoDoErro } from "../../src/monitoring/alerta";
import { alertasEnviados, avisarWebhook } from "../../src/monitoring/webhook";

const WEBHOOK =
  "https://hooks.exemplo.test/servicos/T000/B000/segredo-do-canal";

describe("enviarAlerta", () => {
  let log: ReturnType<typeof vi.spyOn>;
  const fetchFalso = vi.fn();

  beforeEach(() => {
    log = vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchFalso.mockReset();
    vi.stubGlobal("fetch", fetchFalso);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const linhas = () =>
    log.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");

  it("sem webhook: só a linha [mesa10:alerta] no log, sem POST", async () => {
    vi.stubEnv("MESA10_ALERTA_WEBHOOK", "");
    await enviarAlerta("retenção de 90 dias falhou", { erro: "TypeError" });
    expect(linhas()).toBe(
      '[mesa10:alerta] retenção de 90 dias falhou {"erro":"TypeError"}',
    );
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it("com webhook: POST JSON {text} com a mesma linha limpa", async () => {
    vi.stubEnv("MESA10_ALERTA_WEBHOOK", WEBHOOK);
    fetchFalso.mockResolvedValue(new Response("ok"));
    await enviarAlerta("falhou para ana.souza@gmail.com", {
      erro: "Error",
      nome: "Ana Souza",
      token: "ya29.token-de-acesso",
    });
    expect(fetchFalso).toHaveBeenCalledTimes(1);
    const [url, pedido] = fetchFalso.mock.calls[0];
    expect(url).toBe(WEBHOOK);
    expect(pedido.method).toBe("POST");
    expect(pedido.headers).toEqual({ "content-type": "application/json" });
    expect(pedido.signal).toBeInstanceOf(AbortSignal);
    const { text } = JSON.parse(pedido.body);
    expect(text).toBe(linhas());
    expect(text).toMatch(/^\[mesa10:alerta\] falhou para \[e-mail oculto\]/);
    for (const segredo of ["gmail.com", "Ana Souza", "ya29."])
      expect(text).not.toContain(segredo);
  });

  it("webhook que recusa: não rejeita e registra só o código HTTP", async () => {
    vi.stubEnv("MESA10_ALERTA_WEBHOOK", WEBHOOK);
    fetchFalso.mockResolvedValue(new Response("não", { status: 404 }));
    await expect(enviarAlerta("evento")).resolves.toBeUndefined();
    expect(linhas()).toMatch(
      /envio do alerta ao webhook falhou \{"tipo":"HTTP 404"\}/,
    );
    expect(linhas()).not.toContain("segredo-do-canal");
  });

  it("webhook fora do ar ou lento: não rejeita e registra só o tipo do erro", async () => {
    vi.stubEnv("MESA10_ALERTA_WEBHOOK", WEBHOOK);
    const erro = new Error(`falhou ao conectar em ${WEBHOOK}`);
    erro.name = "TimeoutError";
    fetchFalso.mockRejectedValue(erro);
    await expect(enviarAlerta("evento")).resolves.toBeUndefined();
    expect(linhas()).toMatch(/\{"tipo":"TimeoutError"\}/);
    expect(linhas()).not.toContain("segredo-do-canal");
  });

  it("alertarEquipe (avisos de teto da IA) também vai ao webhook", async () => {
    vi.stubEnv("MESA10_ALERTA_WEBHOOK", WEBHOOK);
    fetchFalso.mockResolvedValue(new Response("ok"));
    alertarEquipe("uso de IA chegou a 80% do teto do mês", { mes: "2026-12" });
    await alertasEnviados();
    expect(linhas()).toMatch(/^\[mesa10:alerta\] uso de IA chegou a 80%/);
    expect(JSON.parse(fetchFalso.mock.calls[0][1].body).text).toBe(linhas());
  });

  it("aoFalhar que lança: avisarWebhook não rejeita e o chama uma vez só", async () => {
    vi.stubEnv("MESA10_ALERTA_WEBHOOK", WEBHOOK);
    const aoFalhar = vi.fn(() => {
      throw new Error("o registro da falha também falhou");
    });
    fetchFalso.mockResolvedValue(new Response("não", { status: 500 }));
    await expect(avisarWebhook("evento", aoFalhar)).resolves.toBeUndefined();
    expect(aoFalhar).toHaveBeenCalledTimes(1);
    expect(aoFalhar).toHaveBeenCalledWith("HTTP 500");

    aoFalhar.mockClear();
    fetchFalso.mockRejectedValue(new TypeError("fetch failed"));
    await expect(avisarWebhook("evento", aoFalhar)).resolves.toBeUndefined();
    expect(aoFalhar).toHaveBeenCalledTimes(1);
    expect(aoFalhar).toHaveBeenCalledWith("TypeError");
    await expect(alertasEnviados()).resolves.toBeUndefined();
  });

  it("tipoDoErro: só o nome, nunca a mensagem", () => {
    expect(tipoDoErro(new TypeError("Ana Souza"))).toBe("TypeError");
    expect(tipoDoErro("texto solto")).toBe("desconhecido");
  });
});
