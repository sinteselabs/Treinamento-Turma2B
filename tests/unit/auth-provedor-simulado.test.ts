import { describe, expect, it } from "vitest";
import type { Cookie, OpcoesDeCookie } from "../../src/auth/provedor";
import {
  criarProvedorSimulado,
  idSimulado,
} from "../../src/auth/provedor-simulado";

function poteEmMemoria() {
  const cookies = new Map<string, string>();
  return {
    getAll: (): Cookie[] =>
      [...cookies].map(([name, value]) => ({ name, value })),
    set: (name: string, value: string, opcoes?: OpcoesDeCookie) => {
      if (opcoes?.maxAge === 0) cookies.delete(name);
      else cookies.set(name, value);
    },
  };
}

describe("provedor simulado", () => {
  const pedido = {
    email: "ana@exemplo.com",
    criarConta: true,
    nome: "Ana",
    urlDeRetorno: "http://localhost/auth/confirmar",
  };
  const token = (link: string) => new URL(link).searchParams;

  it("o id é estável e tem formato de UUID", () => {
    expect(idSimulado("a@b.co")).toBe(idSimulado("a@b.co"));
    expect(idSimulado("a@b.co")).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it("o link vale uma vez e abre a sessão", async () => {
    const provedor = criarProvedorSimulado();
    const pote = poteEmMemoria();
    await provedor.enviarLink(pote, pedido);
    const link = provedor.caixaDeEntrada()[0].link;
    expect(await provedor.confirmar(pote, token(link))).toMatchObject({
      email: "ana@exemplo.com",
      nome: "Ana",
    });
    expect(await provedor.usuario(pote)).toMatchObject({ nome: "Ana" });
    expect(await provedor.confirmar(poteEmMemoria(), token(link))).toBe(null);
    await provedor.sair(pote);
    expect(await provedor.usuario(pote)).toBe(null);
  });

  it("link e sessão vencidos não valem", async () => {
    let agora = 0;
    const provedor = criarProvedorSimulado({
      agora: () => agora,
      duracaoDoLinkMs: 10,
      duracaoDaSessaoMs: 5_000,
    });
    const pote = poteEmMemoria();
    await provedor.enviarLink(pote, pedido);
    agora = 11;
    expect(
      await provedor.confirmar(pote, token(provedor.caixaDeEntrada()[0].link)),
    ).toBe(null);

    await provedor.enviarLink(pote, pedido);
    await provedor.confirmar(pote, token(provedor.caixaDeEntrada()[0].link));
    expect(await provedor.usuario(pote)).not.toBe(null);
    agora = 10_000;
    expect(await provedor.usuario(pote)).toBe(null);
  });

  it("o cookie de sessão é httpOnly, secure e sameSite=lax, ao abrir e ao sair", async () => {
    const provedor = criarProvedorSimulado();
    const opcoes: (OpcoesDeCookie | undefined)[] = [];
    const pote = {
      getAll: (): Cookie[] => [],
      set: (_n: string, _v: string, o?: OpcoesDeCookie) => {
        opcoes.push(o);
      },
    };
    await provedor.enviarLink(pote, pedido);
    await provedor.confirmar(pote, token(provedor.caixaDeEntrada()[0].link));
    await provedor.sair(pote);
    expect(opcoes).toHaveLength(2);
    for (const o of opcoes) {
      expect(o).toMatchObject({
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
      });
    }
    expect(opcoes[1]?.maxAge).toBe(0);
  });

  it("cookie adulterado não vale", async () => {
    const provedor = criarProvedorSimulado();
    const pote = poteEmMemoria();
    await provedor.enviarLink(pote, pedido);
    await provedor.confirmar(pote, token(provedor.caixaDeEntrada()[0].link));
    const [corpo, assinatura] = pote.getAll()[0].value.split(".");
    const falso = Buffer.from(
      JSON.stringify({ id: "x", email: "x@y.z", expira: 9e15 }),
    ).toString("base64url");
    pote.set("mesa10-sessao", `${falso}.${assinatura}`);
    expect(await provedor.usuario(pote)).toBe(null);
    expect(corpo).not.toBe(falso);
  });
});
