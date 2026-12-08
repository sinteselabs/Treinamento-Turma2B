import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { apagarCookieDepoisDe } from "../../src/establishments/conexao";
import { escolherAcao } from "../../src/establishments/escolha";
import { alvoValido, enderecoDaTela } from "../../src/establishments/reconexao";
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

  describe("com a reconexão pedida (?reconectar=<id>)", () => {
    it("o perfil do estabelecimento pedido, desconectado: reconecta", () => {
      const l = loja("desconectado");
      expect(escolherAcao(l, dono, l.id)).toBe("reconectar");
      expect(escolherAcao(l, dono, l.id.toUpperCase())).toBe("reconectar");
    });

    it("já reconectado (envio duplo): já registrado", () => {
      const l = loja("conectado");
      expect(escolherAcao(l, dono, l.id)).toBe("ja-registrado");
    });

    it("outro perfil, livre ou de outro estabelecimento: recusa sem criar", () => {
      const pedido = randomUUID();
      expect(escolherAcao(null, dono, pedido)).toBe("outro-perfil");
      expect(escolherAcao(loja("desconectado"), dono, pedido)).toBe(
        "outro-perfil",
      );
    });

    it("estabelecimento de outra conta: recusa", () => {
      const l = loja("desconectado", outro);
      expect(escolherAcao(l, dono, l.id)).toBe("de-outra-conta");
    });
  });
});

describe("reconexão: endereço da tela e cookie da conexão", () => {
  const id = randomUUID();

  it("o endereço leva o estabelecimento pedido e o erro, e ignora id malformado", () => {
    expect(enderecoDaTela({})).toBe("/estabelecimentos/novo");
    expect(enderecoDaTela({ reconectar: id.toUpperCase() })).toBe(
      `/estabelecimentos/novo?reconectar=${id}`,
    );
    expect(enderecoDaTela({ reconectar: id, erro: "perfil-diferente" })).toBe(
      `/estabelecimentos/novo?reconectar=${id}&erro=perfil-diferente`,
    );
    expect(enderecoDaTela({ reconectar: "x&erro=1", erro: "expirada" })).toBe(
      "/estabelecimentos/novo?erro=expirada",
    );
    expect(alvoValido(["x"])).toBeNull();
  });

  it("retorno sem state ou com state trocado não apaga o cookie da conexão", () => {
    expect(apagarCookieDepoisDe("state-invalido")).toBe(false);
    expect(apagarCookieDepoisDe("expirada")).toBe(true);
    expect(apagarCookieDepoisDe("acesso-falhou")).toBe(true);
  });

  it("as recusas da reconexão dizem que nada mudou", () => {
    expect(MENSAGENS["perfil-diferente"]).toContain("Nada mudou.");
    expect(MENSAGENS["reconexao-negada"]).toMatch(/^Só o root/);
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
