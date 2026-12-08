import { describe, expect, it } from "vitest";
import {
  AUTOR_ANONIMO,
  converterAvaliacao,
  converterResposta,
  EMAIL_REMOVIDO,
  type AvaliacaoDoGoogle,
} from "../../src/google/conversao";

const base: AvaliacaoDoGoogle = {
  name: "accounts/1/locations/2/reviews/abc",
  reviewId: "abc",
  reviewer: {
    displayName: "Ana Souza",
    profilePhotoUrl: "https://foto",
    email: "ana@exemplo.com",
  },
  starRating: "FOUR",
  comment: "Muito bom.",
  createTime: "2026-12-01T10:00:00Z",
  updateTime: "2026-12-02T10:00:00Z",
};

describe("conversão de avaliação do Google", () => {
  it("guarda só nome exibido, estrelas, texto, data, id e se tem resposta", () => {
    const a = converterAvaliacao(base);
    expect(a).toEqual({
      id: "abc",
      nomeExibido: "Ana Souza",
      estrelas: 4,
      texto: "Muito bom.",
      data: new Date("2026-12-01T10:00:00Z"),
      respondidaPeloDono: false,
    });
    expect(Object.keys(a).sort()).toEqual(
      [
        "data",
        "estrelas",
        "id",
        "nomeExibido",
        "respondidaPeloDono",
        "texto",
      ].sort(),
    );
  });

  it("descarta qualquer e-mail, inclusive no nome e no texto", () => {
    const a = converterAvaliacao({
      ...base,
      reviewer: {
        displayName: "carla@exemplo.com",
        email: "carla@exemplo.com",
      },
      comment: "Falem comigo em carla.s@exemplo.com.br, obrigado",
    });
    const tudo = JSON.stringify(a);
    expect(tudo).not.toMatch(/@/);
    expect(a.nomeExibido).toBe(AUTOR_ANONIMO);
    expect(a.texto).toBe(`Falem comigo em ${EMAIL_REMOVIDO}, obrigado`);
  });

  it("autor anônimo e avaliação sem texto", () => {
    const a = converterAvaliacao({
      ...base,
      reviewer: { displayName: "Fulano", isAnonymous: true },
      comment: undefined,
      starRating: "FIVE",
    });
    expect(a.nomeExibido).toBe(AUTOR_ANONIMO);
    expect(a.texto).toBe("");
    expect(a.estrelas).toBe(5);
  });

  it("marca a avaliação já respondida pelo dono e lê a resposta", () => {
    const reply = { comment: "Obrigado!", updateTime: "2026-12-03T00:00:00Z" };
    expect(
      converterAvaliacao({ ...base, reviewReply: reply }).respondidaPeloDono,
    ).toBe(true);
    expect(converterResposta(reply)).toEqual({
      texto: "Obrigado!",
      data: new Date("2026-12-03T00:00:00Z"),
    });
    expect(converterResposta(undefined)).toBeNull();
  });
});
