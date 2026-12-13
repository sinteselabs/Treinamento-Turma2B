// Rota de saúde para o monitor de disponibilidade (05-03b, Q-04): 200 com o banco no ar,
// 503 com o banco fora ou lento, nunca em cache e sem detalhe da falha.
import { afterEach, describe, expect, it, vi } from "vitest";
import { bancoResponde } from "../../src/monitoring/saude";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("../../src/data/banco", () => ({ banco: () => ({ query }) }));

const rota = await import("../../app/api/saude/route");

describe("rota /api/saude", () => {
  afterEach(() => query.mockReset());

  it("banco ok: 200 {situacao: ok}, sem cache", async () => {
    query.mockResolvedValue({ rows: [{ "?column?": 1 }] });
    const r = await rota.GET();
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ situacao: "ok" });
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect(query).toHaveBeenCalledWith("select 1");
    expect(rota.dynamic).toBe("force-dynamic");
  });

  it("banco fora: 503 {situacao: falha}, sem a mensagem do erro", async () => {
    query.mockRejectedValue(new Error("connect ECONNREFUSED 10.0.0.1:5432"));
    const r = await rota.GET();
    expect(r.status).toBe(503);
    expect(await r.text()).toBe('{"situacao":"falha"}');
    expect(r.headers.get("cache-control")).toBe("no-store");
  });
});

describe("bancoResponde", () => {
  it("banco que não responde no limite conta como fora", async () => {
    const lento = { query: () => new Promise<never>(() => {}) };
    expect(await bancoResponde(() => lento, 10)).toBe(false);
  });

  it("sem DATABASE_URL (abrir lança): fora, sem rejeitar", async () => {
    const abrir = () => {
      throw new Error("Defina DATABASE_URL");
    };
    expect(await bancoResponde(abrir, 10)).toBe(false);
  });
});
