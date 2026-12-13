// Onde o proxy roda (05-03, #27): a rota de saúde fica de fora, para responder 503 mesmo
// sem as chaves do Supabase; as demais rotas continuam passando pelo proxy.
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";
import { config } from "../../proxy";

const roda = (url: string) => unstable_doesMiddlewareMatch({ config, url });

describe("matcher do proxy", () => {
  it("não roda na rota de saúde", () => {
    expect(roda("/api/saude")).toBe(false);
  });

  it("continua rodando nas outras rotas, inclusive as parecidas", () => {
    for (const url of [
      "/",
      "/entrar",
      "/painel",
      "/convites/aceitar/abc",
      "/api/cron/recepcao",
      "/api/saudeX",
      "/api/saude/outra",
    ])
      expect(roda(url), url).toBe(true);
  });

  it("não roda nos arquivos do Next nem nos ícones", () => {
    for (const url of ["/_next/static/a.js", "/_next/image", "/favicon.ico"])
      expect(roda(url), url).toBe(false);
  });
});
