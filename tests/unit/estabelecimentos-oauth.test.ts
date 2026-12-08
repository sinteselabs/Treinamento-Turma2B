import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { escolherAcao } from "../../src/establishments/escolha";
import {
  MENSAGENS,
  mensagemDoMotivo,
} from "../../src/establishments/mensagens";
import {
  hashDoState,
  novoState,
  stateConfere,
} from "../../src/establishments/state";

describe("state do OAuth", () => {
  it("é aleatório, e só o hash (SHA-256) é guardado", () => {
    const a = novoState();
    const b = novoState();
    expect(a.state).not.toBe(b.state);
    expect(a.state).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(a.hash).not.toContain(a.state);
    expect(hashDoState(a.state)).toBe(a.hash);
  });

  it("confere com o hash do próprio state", () => {
    const { state, hash } = novoState();
    expect(stateConfere(state, hash)).toBe(true);
  });

  it("recusa state ausente, vazio, trocado ou malformado", () => {
    const { hash } = novoState();
    const outro = novoState().state;
    for (const recebido of [null, undefined, "", outro, "curto", `${outro}x`])
      expect(stateConfere(recebido, hash)).toBe(false);
  });

  it("recusa quando não há hash guardado", () => {
    const { state } = novoState();
    expect(stateConfere(state, null)).toBe(false);
    expect(stateConfere(state, "")).toBe(false);
    expect(stateConfere(state, "abc")).toBe(false);
  });
});

describe("escolha entre criar e reconectar", () => {
  const dono = randomUUID();
  const outro = randomUUID();
  const loja = (situacao: "conectado" | "desconectado", rootId = dono) => ({
    id: randomUUID(),
    situacao,
    rootId,
  });

  it("perfil livre: cria", () => {
    expect(escolherAcao(null, dono)).toBe("criar");
  });

  it("perfil do próprio dono, conectado: já registrado (envio duplo)", () => {
    expect(escolherAcao(loja("conectado"), dono)).toBe("ja-registrado");
  });

  it("perfil do próprio dono, desconectado: reconecta (#12)", () => {
    expect(escolherAcao(loja("desconectado"), dono)).toBe("reconectar");
  });

  it("perfil de outra conta: recusa, conectado ou não", () => {
    expect(escolherAcao(loja("conectado", outro), dono)).toBe("de-outra-conta");
    expect(escolherAcao(loja("desconectado", outro), dono)).toBe(
      "de-outra-conta",
    );
  });
});

describe("mensagens da tela", () => {
  it("o acesso recusado diz que o acesso ao Google falhou (FR-03)", () => {
    expect(mensagemDoMotivo("acesso-falhou")).toMatch(
      /^O acesso ao Google falhou\. Nada foi registrado\./,
    );
  });

  it("sem perfil, explica que o perfil é obrigatório", () => {
    expect(MENSAGENS["sem-perfil"]).toContain("o perfil é obrigatório");
  });

  it("motivo desconhecido ou herdado de Object não mostra nada", () => {
    for (const m of ["inventado", "toString", "__proto__", undefined, ["x"]])
      expect(mensagemDoMotivo(m)).toBeUndefined();
  });
});
