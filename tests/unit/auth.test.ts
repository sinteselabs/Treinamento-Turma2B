import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { textoDoBotao } from "../../app/entrar/FormularioDeEntrada";
import { ehRotaInterna } from "../../proxy";
import { tipoDeProvedor } from "../../src/auth/escolher";
import { temCookieDeSessao } from "../../src/auth/provedor";
import {
  criarProvedorSimulado,
  idSimulado,
} from "../../src/auth/provedor-simulado";
import {
  mascararEmail,
  mascararEmails,
  registrar,
} from "../../src/auth/registro";
import {
  normalizarEmail,
  temErros,
  validarEntrada,
} from "../../src/auth/validacao";
import type { Cookie, OpcoesDeCookie } from "../../src/auth/provedor";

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

describe("validação de Entrar e Criar conta", () => {
  it("pede e-mail e recusa e-mail incompleto", () => {
    expect(validarEntrada("entrar", { nome: "", email: "" }).email).toBe(
      "Digite seu e-mail.",
    );
    expect(
      validarEntrada("entrar", { nome: "", email: "pessoa@exemplo" }).email,
    ).toBe("Digite um e-mail completo, como nome@exemplo.com.");
    expect(
      temErros(validarEntrada("entrar", { nome: "", email: "a@b.co" })),
    ).toBe(false);
  });

  it("ao criar conta, pede o nome com até 120 caracteres", () => {
    expect(validarEntrada("criar", { nome: " ", email: "a@b.co" }).nome).toBe(
      "Digite seu nome.",
    );
    expect(
      validarEntrada("criar", { nome: "x".repeat(121), email: "a@b.co" }).nome,
    ).toBe("O nome pode ter até 120 caracteres.");
    expect(validarEntrada("entrar", { nome: "", email: "a@b.co" }).nome).toBe(
      undefined,
    );
  });

  it("normaliza o e-mail", () => {
    expect(normalizarEmail("  Pessoa@Exemplo.COM ")).toBe("pessoa@exemplo.com");
  });
});

describe("registro sem e-mail completo", () => {
  it("mascara e-mails em texto e em objetos", () => {
    expect(mascararEmail("pessoa@exemplo.com")).toBe("p***@exemplo.com");
    expect(
      mascararEmails({ para: "ana@x.com.br", lista: ["b@y.io"], n: 1 }),
    ).toEqual({ para: "a***@x.com.br", lista: ["b***@y.io"], n: 1 });
  });

  it("nenhuma linha registrada leva o e-mail completo", () => {
    const saida = vi.fn();
    registrar(
      "falha para pessoa@exemplo.com",
      { email: "pessoa@exemplo.com" },
      saida,
    );
    const linha = saida.mock.calls[0][0] as string;
    expect(linha).toContain("[mesa10:auth]");
    expect(linha).not.toContain("pessoa@exemplo.com");
  });

  it("autenticação e telas só escrevem log por registrar()", () => {
    const pastas = ["src/auth", "app", "proxy.ts"];
    const arquivos: string[] = [];
    const varrer = (p: string) => {
      if (statSync(p).isDirectory())
        for (const f of readdirSync(p)) varrer(path.join(p, f));
      else if (/\.(ts|tsx)$/.test(p)) arquivos.push(p);
    };
    pastas.forEach(varrer);
    const comConsole = arquivos.filter(
      (a) =>
        !a.endsWith(path.join("auth", "registro.ts")) &&
        /\bconsole\./.test(readFileSync(a, "utf8")),
    );
    expect(comConsole).toEqual([]);
  });
});

describe("escolha do provedor", () => {
  it("simulado fora de produção e recusado em produção", () => {
    expect(tipoDeProvedor({ MESA10_AUTH: "simulado" })).toBe("simulado");
    expect(() =>
      tipoDeProvedor({ MESA10_AUTH: "simulado", VERCEL_ENV: "production" }),
    ).toThrow(/produção/);
    expect(tipoDeProvedor({ NODE_ENV: "development" })).toBe("simulado");
    expect(() => tipoDeProvedor({ NODE_ENV: "production" })).toThrow(
      /SUPABASE_URL/,
    );
  });

  it("Supabase quando as chaves existem", () => {
    expect(
      tipoDeProvedor({
        NODE_ENV: "production",
        SUPABASE_URL: "https://x.supabase.co",
        SUPABASE_PUBLISHABLE_KEY: "chave",
      }),
    ).toBe("supabase");
  });
});

describe("proxy", () => {
  it("reconhece rotas internas e cookies de sessão", () => {
    expect(ehRotaInterna("/painel")).toBe(true);
    expect(ehRotaInterna("/estabelecimentos/novo")).toBe(true);
    expect(ehRotaInterna("/entrar")).toBe(false);
    expect(ehRotaInterna("/painelx")).toBe(false);
    expect(temCookieDeSessao(["mesa10-sessao"])).toBe(true);
    expect(temCookieDeSessao(["sb-abc-auth-token.0"])).toBe(true);
    expect(temCookieDeSessao(["outro"])).toBe(false);
  });
});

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

describe("botão do formulário", () => {
  it("diz o que faz e avisa enquanto envia", () => {
    expect(textoDoBotao("entrar", false)).toBe("Entrar");
    expect(textoDoBotao("criar", false)).toBe("Criar conta");
    expect(textoDoBotao("criar", true)).toBe("Enviando…");
  });
});
