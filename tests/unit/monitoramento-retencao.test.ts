// A rota da retenção (05-02) responde 500 e alerta a equipe quando a retenção quebra, só
// com o tipo do erro (05-03b). Banco e retenção são trocados por dublês.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { aplicarRetencao } = vi.hoisted(() => ({ aplicarRetencao: vi.fn() }));
vi.mock("../../src/data/banco", () => ({ banco: () => ({}) }));
vi.mock("../../src/reviews/retencao", () => ({ aplicarRetencao }));

const { GET } = await import("../../app/api/cron/retencao/route");

const SEGREDO = "segredo-de-teste-com-32-caracteres";
const chamar = () =>
  GET(
    new Request("http://localhost/api/cron/retencao", {
      headers: { authorization: `Bearer ${SEGREDO}` },
    }),
  );

describe("rota /api/cron/retencao com falha", () => {
  let alerta: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", SEGREDO);
    vi.stubEnv("MESA10_ALERTA_WEBHOOK", "");
    vi.spyOn(console, "info").mockImplementation(() => {});
    alerta = vi.spyOn(console, "warn").mockImplementation(() => {});
    aplicarRetencao.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("retenção que quebra: 500 e alerta só com o tipo do erro", async () => {
    aplicarRetencao.mockRejectedValue(new RangeError("Ana Souza segredo"));
    const r = await chamar();
    expect(r.status).toBe(500);
    expect(await r.json()).toEqual({ erro: "retenção falhou" });
    const linhas = alerta.mock.calls.join("\n");
    expect(linhas).toBe(
      '[mesa10:alerta] retenção de 90 dias falhou {"erro":"RangeError"}',
    );
  });

  it("retenção que dá certo: 200 com as contagens e sem alerta", async () => {
    aplicarRetencao.mockResolvedValue({ textosApagados: 2 });
    const r = await chamar();
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ textosApagados: 2 });
    expect(alerta).not.toHaveBeenCalled();
  });
});
