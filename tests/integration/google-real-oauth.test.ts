// Cliente real com `fetch` substituído (02-01), parte OAuth e erros: sem rede, confere
// os pedidos montados, o mapeamento dos erros e que nenhum token sai em mensagem ou log.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  criarClienteReal,
  usuarioDoIdToken,
} from "../../src/google/cliente-real";
import * as api from "../../src/google/endpoints";

type Pedido = { url: string; init: RequestInit };

function googleFalso(
  rotas: (url: URL, init: RequestInit) => [number, unknown],
) {
  const pedidos: Pedido[] = [];
  const buscar = (async (entrada: string, init: RequestInit = {}) => {
    pedidos.push({ url: entrada, init });
    const [status, corpo] = rotas(new URL(entrada), init);
    return new Response(JSON.stringify(corpo), { status });
  }) as typeof fetch;
  const cliente = criarClienteReal({
    clientId: "id-do-cliente",
    clientSecret: "GOCSPX-segredo",
    fetch: buscar,
  });
  return { cliente, pedidos };
}

afterEach(() => vi.restoreAllMocks());

describe("cliente real: OAuth e erros", () => {
  it("endereço de consentimento com escopo, offline e consent", () => {
    const { cliente } = googleFalso(() => [200, {}]);
    const u = new URL(
      cliente.enderecoDeConsentimento({
        state: "abc",
        redirectUri: "https://m/v",
      }),
    );
    expect(`${u.origin}${u.pathname}`).toBe(api.OAUTH_CONSENTIMENTO);
    expect(Object.fromEntries(u.searchParams)).toMatchObject({
      client_id: "id-do-cliente",
      redirect_uri: "https://m/v",
      response_type: "code",
      scope: api.ESCOPO,
      access_type: "offline",
      prompt: "consent",
      state: "abc",
    });
  });

  it("troca o código e renova o acesso", async () => {
    const { cliente, pedidos } = googleFalso((_u, init) => {
      const corpo = new URLSearchParams(String(init.body));
      return corpo.get("grant_type") === "authorization_code"
        ? [
            200,
            { access_token: "ya29.a", refresh_token: "1//r", expires_in: 3599 },
          ]
        : [200, { access_token: "ya29.b", expires_in: 3599 }];
    });
    const t = await cliente.trocarCodigo({
      codigo: "4/c",
      redirectUri: "https://m/v",
    });
    expect(t).toMatchObject({
      acesso: "ya29.a",
      renovacao: "1//r",
      usuarioGoogle: null,
    });
    expect(t.expiraEm.getTime()).toBeGreaterThan(Date.now());
    expect((await cliente.renovarAcesso("1//r")).acesso).toBe("ya29.b");
    expect(pedidos[0].url).toBe(api.OAUTH_TOKEN);
    expect(
      Object.fromEntries(new URLSearchParams(String(pedidos[0].init.body))),
    ).toMatchObject({
      code: "4/c",
      client_secret: "GOCSPX-segredo",
      redirect_uri: "https://m/v",
    });
  });

  it("D-019: pede openid e guarda só o sub do id_token", async () => {
    expect(api.ESCOPO.split(" ")).toEqual([
      "openid",
      "https://www.googleapis.com/auth/business.manage",
    ]);
    const jwt = (dados: object) =>
      `e30.${Buffer.from(JSON.stringify(dados)).toString("base64url")}.assinatura`;
    const troca = async (idToken: string) => {
      const { cliente } = googleFalso(() => [
        200,
        {
          access_token: "a",
          refresh_token: "r",
          expires_in: 1,
          id_token: idToken,
        },
      ]);
      return (await cliente.trocarCodigo({ codigo: "c", redirectUri: "/v" }))
        .usuarioGoogle;
    };
    expect(await troca(jwt({ sub: "1098765432", email: "x@y.com" }))).toBe(
      "1098765432",
    );
    expect(usuarioDoIdToken(jwt({ sub: "com espaço" }))).toBeNull();
    expect(usuarioDoIdToken(jwt({}))).toBeNull();
    expect(usuarioDoIdToken("lixo")).toBeNull();
    expect(usuarioDoIdToken("a.%%%.b")).toBeNull();
    expect(usuarioDoIdToken(undefined)).toBeNull();
  });

  it("renovação revogada vira credencial revogada, sem token na mensagem nem no log", async () => {
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    const { cliente } = googleFalso(() => [400, { error: "invalid_grant" }]);
    const erro = await cliente
      .renovarAcesso("1//renovacao-secreta")
      .catch((e) => e);
    expect(erro.tipo).toBe("credencial-revogada");
    const saida = [erro.message, ...log.mock.calls.flat()].join("\n");
    expect(saida).not.toMatch(/renovacao-secreta|GOCSPX/);
  });

  it("limite, indisponível, não encontrado e falha de rede", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    for (const [status, tipo] of [
      [429, "limite-de-uso"],
      [503, "indisponivel"],
      [404, "nao-encontrado"],
    ] as const) {
      const { cliente } = googleFalso(() => [
        status,
        { error: { status: "X" } },
      ]);
      await expect(cliente.listarLocais("ya29.x")).rejects.toMatchObject({
        tipo,
      });
    }
    const cliente = criarClienteReal({
      clientId: "id",
      clientSecret: "s",
      fetch: (async () => {
        throw new TypeError("fetch failed");
      }) as typeof fetch,
    });
    await expect(cliente.listarLocais("ya29.x")).rejects.toMatchObject({
      tipo: "indisponivel",
    });
  });
});
