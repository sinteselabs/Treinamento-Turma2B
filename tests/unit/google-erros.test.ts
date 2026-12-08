import { describe, expect, it } from "vitest";
import { erroDaResposta, erroDeRede, ErroGoogle } from "../../src/google/erros";

/** 403 no formato das APIs do Google, com o `ErrorInfo` em `details` (#45). */
function negado(reason: string) {
  return {
    error: {
      code: 403,
      status: "PERMISSION_DENIED",
      details: [
        { "@type": "type.googleapis.com/google.rpc.ErrorInfo", reason },
      ],
    },
  };
}

describe("mapeamento de erros do Google", () => {
  it.each([
    [400, { error: "invalid_grant" }, "credencial-revogada"],
    [401, { error: { status: "UNAUTHENTICATED" } }, "credencial-revogada"],
    [403, { error: { status: "PERMISSION_DENIED" } }, "sem-permissao"],
    [403, negado("SERVICE_DISABLED"), "sem-permissao"],
    [403, negado("ACCESS_TOKEN_SCOPE_INSUFFICIENT"), "credencial-revogada"],
    [403, negado("ACCESS_TOKEN_EXPIRED"), "credencial-revogada"],
    [
      403,
      { error: { status: "PERMISSION_DENIED", details: "x" } },
      "sem-permissao",
    ],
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
    expect(new ErroGoogle("sem-permissao").temporario).toBe(false);
  });

  it("a mensagem não repete o corpo da resposta", () => {
    const erro = erroDaResposta(401, {
      error: { status: "UNAUTHENTICATED", message: "token ya29.segredo" },
    });
    expect(erro.message).not.toContain("ya29");
    expect(erro.message).toContain("401 UNAUTHENTICATED");
  });
});
