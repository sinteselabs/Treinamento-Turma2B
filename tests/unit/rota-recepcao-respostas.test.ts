// A rota do agendador devolve o resultado da recepção mesmo quando a etapa das respostas
// falha (03-02, 03-03). Banco, Google e recepção são trocados por dublês.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { recepcao, rodadaDeRespostas } = vi.hoisted(() => ({
  recepcao: { estabelecimentos: 1, novas: 2 },
  rodadaDeRespostas: vi.fn(),
}));

vi.mock("../../src/data/banco", () => ({ banco: () => ({}) }));
vi.mock("../../src/google/escolher", () => ({ clienteGoogle: () => ({}) }));
vi.mock("../../src/reviews/recepcao", () => ({
  rodadaDeRecepcao: async () => recepcao,
}));
vi.mock("../../src/ai/rodada", () => ({ rodadaDeRespostas }));

const { GET } = await import("../../app/api/cron/recepcao/route");

const SEGREDO = "segredo-de-teste-com-32-caracteres";
const chamar = () =>
  GET(
    new Request("http://localhost/api/cron/recepcao", {
      headers: { authorization: `Bearer ${SEGREDO}` },
    }),
  );

describe("rota /api/cron/recepcao com falha nas respostas", () => {
  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", SEGREDO);
    vi.stubEnv("MESA10_IA", "simulado");
    vi.spyOn(console, "info").mockImplementation(() => {});
    rodadaDeRespostas.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("configuração da IA inválida: 200 com a recepção e a etapa falhou", async () => {
    vi.stubEnv("MESA10_IA_TETO_MENSAL_USD", "muito");
    const r = await chamar();
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({
      ...recepcao,
      respostas: { situacao: "falhou" },
    });
    expect(rodadaDeRespostas).not.toHaveBeenCalled();
  });

  it("modelo sem chave em produção: 200 com a etapa falhou", async () => {
    vi.stubEnv("MESA10_IA", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("NODE_ENV", "production");
    const r = await chamar();
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ respostas: { situacao: "falhou" } });
  });

  it("erro na rodada das respostas: 200, a etapa falhou e o log não tem a mensagem", async () => {
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    rodadaDeRespostas.mockRejectedValue(new Error("Ana Souza segredo"));
    const r = await chamar();
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({
      ...recepcao,
      respostas: { situacao: "falhou" },
    });
    expect(log.mock.calls.join("\n")).toMatch(/rodada de respostas falhou/);
    expect(log.mock.calls.join("\n")).not.toMatch(/Ana|segredo/);
  });

  it("rodada que dá certo vai inteira na resposta", async () => {
    rodadaDeRespostas.mockResolvedValue({ geradas: 1, publicadas: 1 });
    expect(await (await chamar()).json()).toEqual({
      ...recepcao,
      respostas: { geradas: 1, publicadas: 1 },
    });
  });
});
