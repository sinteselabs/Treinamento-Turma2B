import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Cookie, OpcoesDeCookie } from "../../src/auth/provedor";
import {
  criarProvedorSimulado,
  idSimulado,
} from "../../src/auth/provedor-simulado";
import { concluirEntrada, pedirLink } from "../../src/auth/servico";
import { abrirBancoIsolado } from "./banco-isolado";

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

const ORIGEM = "http://localhost:3000";

describe("entrar e criar conta", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let agora = 1_000_000;
  const provedor = criarProvedorSimulado({ agora: () => agora });
  const ultimoLink = () =>
    new URL(provedor.caixaDeEntrada()[0].link).searchParams;

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
  });
  afterAll(async () => {
    await banco?.fechar();
  });

  it("criar conta grava o usuário com o id do provedor e leva a registrar", async () => {
    const pote = poteEmMemoria();
    const pedido = await pedirLink(banco.client, provedor, pote, {
      modo: "criar",
      nome: " Ana Souza ",
      email: "Ana@Exemplo.com",
      origem: ORIGEM,
    });
    expect(pedido).toEqual({ ok: true, emailMascarado: "a***@exemplo.com" });
    expect(provedor.caixaDeEntrada()[0].link).toMatch(
      /^http:\/\/localhost:3000\/auth\/confirmar\?token=/,
    );

    const fim = await concluirEntrada(
      banco.client,
      provedor,
      pote,
      ultimoLink(),
    );
    expect(fim).toEqual({
      ok: true,
      usuarioId: idSimulado("ana@exemplo.com"),
      destino: "/estabelecimentos/novo",
    });
    const { rows } = await banco.client.query(
      "select id, nome, email from usuarios",
    );
    expect(rows).toEqual([
      {
        id: idSimulado("ana@exemplo.com"),
        nome: "Ana Souza",
        email: "ana@exemplo.com",
      },
    ]);
  });

  it("e-mail que já tem conta não cria outra", async () => {
    const r = await pedirLink(banco.client, provedor, poteEmMemoria(), {
      modo: "criar",
      nome: "Outra",
      email: "ana@exemplo.com",
      origem: ORIGEM,
    });
    expect(r).toMatchObject({ ok: false, contaExiste: true });
  });

  it("entrar sem conta é recusado antes de enviar o link", async () => {
    const antes = provedor.caixaDeEntrada().length;
    const r = await pedirLink(banco.client, provedor, poteEmMemoria(), {
      modo: "entrar",
      nome: "",
      email: "ninguem@exemplo.com",
      origem: ORIGEM,
    });
    expect(r).toMatchObject({ ok: false, semConta: true });
    expect(provedor.caixaDeEntrada()).toHaveLength(antes);
  });

  it("quem tem estabelecimento entra e vai ao Painel", async () => {
    const id = idSimulado("ana@exemplo.com");
    await banco.client.query(
      `with tom as (insert into tons_de_voz (nome, instrucao) values ('t', 'i') returning id),
            loja as (insert into estabelecimentos (perfil_google, nome, tom_de_voz_id)
                     select 'perfil-auth', 'Cantina', id from tom returning id)
       insert into acessos (usuario_id, estabelecimento_id, papel)
       select $1, id, 'root' from loja`,
      [id],
    );
    const pote = poteEmMemoria();
    await pedirLink(banco.client, provedor, pote, {
      modo: "entrar",
      nome: "",
      email: "ana@exemplo.com",
      origem: ORIGEM,
    });
    expect(
      await concluirEntrada(banco.client, provedor, pote, ultimoLink()),
    ).toMatchObject({ ok: true, destino: "/painel" });
    expect(await provedor.usuario(pote)).toMatchObject({ id });
  });

  it("link usado de novo ou vencido não abre sessão", async () => {
    const pote = poteEmMemoria();
    await pedirLink(banco.client, provedor, pote, {
      modo: "entrar",
      nome: "",
      email: "ana@exemplo.com",
      origem: ORIGEM,
    });
    const link = ultimoLink();
    await concluirEntrada(banco.client, provedor, pote, link);
    const outroPote = poteEmMemoria();
    expect(
      await concluirEntrada(banco.client, provedor, outroPote, link),
    ).toEqual({ ok: false, motivo: "link-invalido" });
    expect(await provedor.usuario(outroPote)).toBe(null);

    await pedirLink(banco.client, provedor, pote, {
      modo: "entrar",
      nome: "",
      email: "ana@exemplo.com",
      origem: ORIGEM,
    });
    agora += 2 * 60 * 60 * 1000;
    expect(
      await concluirEntrada(
        banco.client,
        provedor,
        poteEmMemoria(),
        ultimoLink(),
      ),
    ).toEqual({ ok: false, motivo: "link-invalido" });
  });

  it("sessão vencida deixa de valer", async () => {
    const pote = poteEmMemoria();
    await pedirLink(banco.client, provedor, pote, {
      modo: "entrar",
      nome: "",
      email: "ana@exemplo.com",
      origem: ORIGEM,
    });
    await concluirEntrada(banco.client, provedor, pote, ultimoLink());
    expect(await provedor.usuario(pote)).not.toBe(null);
    agora += 8 * 24 * 60 * 60 * 1000;
    expect(await provedor.usuario(pote)).toBe(null);
  });

  describe("confirmação com o usuário que o provedor devolve", () => {
    // Provedor que confirma sempre o mesmo usuário, como o Supabase com user_metadata.
    function provedorFixo(usuario: {
      id: string;
      email: string;
      nome?: string;
    }) {
      const saidas: string[] = [];
      return {
        saidas,
        provedor: {
          ...provedor,
          confirmar: async () => usuario,
          sair: async () => {
            saidas.push(usuario.id);
          },
        },
      };
    }
    const confirmar = (p: ReturnType<typeof provedorFixo>["provedor"]) =>
      concluirEntrada(banco.client, p, poteEmMemoria(), new URLSearchParams());
    const existe = async (id: string) =>
      (await banco.client.query("select 1 from usuarios where id = $1", [id]))
        .rowCount;

    it("conta-divergente: o e-mail já tem conta com outro id", async () => {
      const id = "00000000-0000-4000-8000-000000000001";
      const f = provedorFixo({ id, email: "ANA@exemplo.com", nome: "Ana" });
      expect(await confirmar(f.provedor)).toEqual({
        ok: false,
        motivo: "conta-divergente",
      });
      expect(f.saidas).toEqual([id]);
      expect(await existe(id)).toBe(0);
    });

    it.each([
      ["sem nome", undefined],
      ["nome só com espaços", "   "],
      ["nome acima de 120 caracteres", "a".repeat(121)],
    ])("sem-conta: %s no provedor não cria usuário", async (_caso, nome) => {
      const id = "00000000-0000-4000-8000-000000000002";
      const f = provedorFixo({ id, email: "novo@exemplo.com", nome });
      expect(await confirmar(f.provedor)).toEqual({
        ok: false,
        motivo: "sem-conta",
      });
      expect(f.saidas).toEqual([id]);
      expect(await existe(id)).toBe(0);
    });

    it("dois confirmes simultâneos do mesmo usuário novo criam uma conta só", async () => {
      const id = "00000000-0000-4000-8000-000000000003";
      const f = provedorFixo({ id, email: "par@exemplo.com", nome: "Par" });
      // O cliente enfileira as consultas intercaladas: as duas buscas pelo id rodam antes
      // dos dois inserts, e o segundo insert encontra a conta já gravada.
      const resultados = await Promise.all([
        confirmar(f.provedor),
        confirmar(f.provedor),
      ]);
      expect(resultados.map((r) => r.ok)).toEqual([true, true]);
      expect(await existe(id)).toBe(1);
    });
  });

  it("falha do provedor vira aviso, sem detalhe técnico", async () => {
    const quebrado = {
      ...provedor,
      enviarLink: async () => {
        throw new Error("smtp caiu");
      },
    };
    const r = await pedirLink(banco.client, quebrado, poteEmMemoria(), {
      modo: "entrar",
      nome: "",
      email: "ana@exemplo.com",
      origem: ORIGEM,
    });
    expect(r).toEqual({
      ok: false,
      erros: {
        geral:
          "Não foi possível enviar o link agora. Tente de novo em alguns minutos.",
      },
    });
  });
});
