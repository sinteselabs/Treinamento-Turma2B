// Cliente real com `fetch` substituído (02-01), parte Business Profile API: sem rede,
// confere os pedidos montados e a leitura de locais, avaliações e respostas.
import { describe, expect, it } from "vitest";
import { criarClienteReal } from "../../src/google/cliente-real";
import * as api from "../../src/google/endpoints";

type Pedido = { url: string; init: RequestInit };
const LOCAL = "accounts/1/locations/2";

function googleFalso(rotas: (url: URL, init: RequestInit) => unknown) {
  const pedidos: Pedido[] = [];
  const buscar = (async (entrada: string, init: RequestInit = {}) => {
    pedidos.push({ url: entrada, init });
    return new Response(JSON.stringify(rotas(new URL(entrada), init)));
  }) as typeof fetch;
  const cliente = criarClienteReal({
    clientId: "id-do-cliente",
    clientSecret: "GOCSPX-segredo",
    fetch: buscar,
  });
  return { cliente, pedidos };
}

const review = (id: string, dia: number, extra = {}) => ({
  reviewId: id,
  reviewer: { displayName: `Pessoa ${id}`, email: `${id}@exemplo.com` },
  starRating: "THREE",
  comment: "ok",
  createTime: `2026-12-0${dia}T00:00:00Z`,
  updateTime: `2026-12-0${dia}T00:00:00Z`,
  ...extra,
});

describe("cliente real: revogação (05-02)", () => {
  it("manda o token ao endpoint de revogação; já inválido não é erro", async () => {
    const pedidos: Pedido[] = [];
    let status = 200;
    const cliente = criarClienteReal({
      clientId: "id-do-cliente",
      clientSecret: "GOCSPX-segredo",
      fetch: (async (url: string, init: RequestInit = {}) => {
        pedidos.push({ url, init });
        return new Response(
          status === 200 ? "{}" : JSON.stringify({ error: "invalid_token" }),
          { status },
        );
      }) as typeof fetch,
    });
    await cliente.revogar("1//renovacao");
    expect(pedidos[0].url).toBe(api.OAUTH_REVOGAR);
    expect(pedidos[0].init.method).toBe("POST");
    expect(String(pedidos[0].init.body)).toBe("token=1%2F%2Frenovacao");
    status = 400;
    await expect(cliente.revogar("1//renovacao")).resolves.toBeUndefined();
    status = 503;
    await expect(cliente.revogar("1//renovacao")).rejects.toMatchObject({
      tipo: "indisponivel",
    });
  });
});

describe("cliente real: Business Profile API", () => {
  it("lista locais de todas as contas, com paginação", async () => {
    const { cliente, pedidos } = googleFalso((u) => {
      if (u.href.startsWith(api.CONTAS))
        return { accounts: [{ name: "accounts/1" }] };
      return u.searchParams.get("pageToken")
        ? { locations: [{ name: "locations/3", title: "B" }] }
        : {
            locations: [{ name: "locations/2", title: "A" }],
            nextPageToken: "p2",
          };
    });
    expect(await cliente.listarLocais("ya29.x")).toEqual([
      { id: "accounts/1/locations/2", titulo: "A" },
      { id: "accounts/1/locations/3", titulo: "B" },
    ]);
    expect(
      (pedidos[0].init.headers as Record<string, string>).Authorization,
    ).toBe("Bearer ya29.x");
    expect(new URL(pedidos[1].url).searchParams.get("readMask")).toBe(
      "name,title",
    );
  });

  it("lista avaliações desde a data, parando na primeira mais antiga", async () => {
    const { cliente, pedidos } = googleFalso((u) =>
      u.searchParams.get("pageToken") === "p2"
        ? { reviews: [review("c", 3), review("d", 1)], nextPageToken: "p3" }
        : {
            reviews: [
              review("a", 5, { reviewReply: { comment: "Valeu" } }),
              review("b", 4),
            ],
            nextPageToken: "p2",
          },
    );
    const desde = new Date("2026-12-02T00:00:00Z");
    const p1 = await cliente.listarAvaliacoes("ya29.x", {
      local: LOCAL,
      desde,
    });
    expect(p1.proximaPagina).toBe("p2");
    expect(p1.listadas).toBe(2);
    expect(p1.avaliacoes[0]).toMatchObject({
      id: "a",
      respondidaPeloDono: true,
      estrelas: 3,
    });
    const p2 = await cliente.listarAvaliacoes("ya29.x", {
      local: LOCAL,
      desde,
      pagina: "p2",
    });
    expect(p2).toMatchObject({
      proximaPagina: null,
      listadas: 1,
      avaliacoes: [{ id: "c" }],
    });
    expect(JSON.stringify([p1, p2])).not.toContain("@");
    const u = new URL(pedidos[0].url);
    expect(`${u.origin}${u.pathname}`).toBe(api.avaliacoes(LOCAL));
    expect(u.searchParams.get("orderBy")).toBe("updateTime desc");
  });

  it("lê e publica a resposta do dono (updateReply)", async () => {
    const { cliente, pedidos } = googleFalso((_u, init) =>
      init.method === "PUT"
        ? { comment: "Obrigado!", updateTime: "2026-12-08T00:00:00Z" }
        : review("a", 5),
    );
    const ref = { local: LOCAL, avaliacao: "a" };
    expect(await cliente.lerResposta("ya29.x", ref)).toBeNull();
    const r = await cliente.publicarResposta("ya29.x", {
      ...ref,
      texto: "Obrigado!",
    });
    expect(r.texto).toBe("Obrigado!");
    expect(pedidos[1].url).toBe(api.resposta(LOCAL, "a"));
    expect(pedidos[1].init.method).toBe("PUT");
    expect(JSON.parse(String(pedidos[1].init.body))).toEqual({
      comment: "Obrigado!",
    });
  });
});
