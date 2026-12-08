import { describe, expect, it } from "vitest";
import { erroDaResposta, erroDeRede, ErroGoogle } from "../../src/google/erros";

describe("mapeamento de erros do Google", () => {
  it.each([
    [400, { error: "invalid_grant" }, "credencial-revogada"],
    [401, { error: { status: "UNAUTHENTICATED" } }, "credencial-revogada"],
    [403, { error: { status: "PERMISSION_DENIED" } }, "credencial-revogada"],
    [429, { error: { status: "RESOURCE_EXHAUSTED" } }, "limite-de-uso"],
    [403, { error: { status: "RESOURCE_EXHAUSTED" } }, "limite-de-uso"],
    [404, { error: { status: "NOT_FOUND" } }, "nao-encontrado"],
    [500, null, "indisponivel"],
    [503, { error: { status: "UNAVAILABLE" } }, "indisponivel"],
    [400, { error: { status: "INVALID_ARGUMENT" } }, "inesperado"],
  ])("%i %j vira %s", (status, corpo, tipo) => {
    const erro = erroDaResposta(status, corpo);
    expect(erro).toBeInstanceOf(ErroGoogle);
    expect(erro.tipo).toBe(tipo);
    expect(erro.status).toBe(status);
  });

  it("falha de rede vira indisponível", () => {
    expect(erroDeRede().tipo).toBe("indisponivel");
  });

  it("limite de uso e indisponível são temporários", () => {
    expect(new ErroGoogle("limite-de-uso").temporario).toBe(true);
    expect(new ErroGoogle("indisponivel").temporario).toBe(true);
    expect(new ErroGoogle("credencial-revogada").temporario).toBe(false);
    expect(new ErroGoogle("nao-encontrado").temporario).toBe(false);
  });

  it("a mensagem não repete o corpo da resposta", () => {
    const erro = erroDaResposta(401, {
      error: { status: "UNAUTHENTICATED", message: "token ya29.segredo" },
    });
    expect(erro.message).not.toContain("ya29");
    expect(erro.message).toContain("401 UNAUTHENTICATED");
  });
});
