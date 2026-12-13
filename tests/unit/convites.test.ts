import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  codigoValido,
  passoDoConvite,
  VALIDADE_DO_CONVITE_DIAS,
  venceu,
} from "../../src/invites/regras";
import { ehRotaInterna } from "../../proxy";

const DIA = 24 * 60 * 60 * 1000;

describe("proxy e o link do convite", () => {
  it("só o aceite abre sem sessão", () => {
    expect(ehRotaInterna("/convites/aceitar")).toBe(false);
    expect(ehRotaInterna("/convites/aceitar/situacao")).toBe(false);
    expect(ehRotaInterna("/convites")).toBe(true);
    expect(ehRotaInterna("/conta")).toBe(true);
    expect(ehRotaInterna("/convites/aceitarx")).toBe(true);
  });
});

describe("código do convite", () => {
  it("aceita um UUID v4 aleatório", () => {
    expect(codigoValido(randomUUID())).toBe(true);
  });

  it("recusa vazio, texto solto e identificador previsível", () => {
    for (const codigo of [
      "",
      "123",
      "' or 1=1 --",
      "00000000-0000-0000-0000-000000000001",
      `${randomUUID()}x`,
    ])
      expect(codigoValido(codigo)).toBe(false);
  });
});

describe("validade do convite", () => {
  const envio = new Date("2026-12-01T12:00:00Z");
  const depois = (ms: number) => new Date(envio.getTime() + ms);

  it("vale por 7 dias (ponto 19, deduzido)", () => {
    expect(VALIDADE_DO_CONVITE_DIAS).toBe(7);
    expect(venceu(envio, depois(7 * DIA - 1))).toBe(false);
    expect(venceu(envio, depois(7 * DIA))).toBe(true);
  });
});

describe("passo de quem abre o link", () => {
  const pendente = { email: "ana@exemplo.com", situacao: "pendente" as const };
  const ana = { email: "Ana@Exemplo.com", temConta: true };

  it("explica o link inválido, usado ou expirado antes de pedir entrada", () => {
    expect(passoDoConvite(null, ana)).toBe("link-invalido");
    expect(passoDoConvite({ ...pendente, situacao: "aceito" }, ana)).toBe(
      "usado",
    );
    expect(passoDoConvite({ ...pendente, situacao: "expirado" }, null)).toBe(
      "expirado",
    );
  });

  it("só a conta com o e-mail do convite aceita", () => {
    expect(passoDoConvite(pendente, null)).toBe("entrar");
    expect(
      passoDoConvite(pendente, { email: "bia@exemplo.com", temConta: true }),
    ).toBe("outro-email");
    expect(passoDoConvite(pendente, { ...ana, temConta: false })).toBe(
      "informar-nome",
    );
    expect(passoDoConvite(pendente, ana)).toBe("aceitar");
  });
});
