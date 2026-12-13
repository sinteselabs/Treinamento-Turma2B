// Cliente real da Google Business Profile API (02-01), com `fetch` nativo (D-012).
// `fetch` pode ser trocado nos testes, para testar sem rede.
import type {
  ClienteGoogle,
  Local,
  PaginaDeAvaliacoes,
  RespostaDoDono,
  TokenDeAcesso,
  Tokens,
} from "./cliente";
import {
  converterAvaliacoes,
  converterResposta,
  dataDeAlteracao,
  type AvaliacaoDoGoogle,
} from "./conversao";
import * as api from "./endpoints";
import { ErroGoogle, erroDaResposta } from "./erros";
import { criarHttp } from "./http";
import { ocultarSempre } from "./redacao";

export type ConfiguracaoGoogle = {
  clientId: string;
  clientSecret: string;
  fetch?: typeof fetch;
};

export function configuracaoGoogle(
  env: Record<string, string | undefined> = process.env,
): ConfiguracaoGoogle | null {
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

type RespostaDeToken = {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  id_token?: string;
};

const SUB_VALIDO = /^[A-Za-z0-9_-]{1,255}$/;

/**
 * O `sub` do id_token recebido direto do Google na troca do código (por TLS, sem
 * intermediário: dispensa conferir a assinatura). Null se faltar ou vier malformado.
 */
export function usuarioDoIdToken(idToken: string | undefined): string | null {
  const meio = idToken?.split(".")[1];
  if (!meio) return null;
  try {
    const { sub } = JSON.parse(Buffer.from(meio, "base64url").toString("utf8"));
    return typeof sub === "string" && SUB_VALIDO.test(sub) ? sub : null;
  } catch {
    return null;
  }
}

export function criarClienteReal(config: ConfiguracaoGoogle): ClienteGoogle {
  const { pedir, comToken, todasAsPaginas } = criarHttp(config.fetch ?? fetch);
  ocultarSempre(config.clientSecret);

  async function token(
    campos: Record<string, string>,
    operacao: string,
  ): Promise<RespostaDeToken> {
    const corpo = new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      ...campos,
    });
    const r = await pedir<RespostaDeToken>(
      api.OAUTH_TOKEN,
      { method: "POST", body: corpo },
      operacao,
    );
    ocultarSempre(r.access_token);
    ocultarSempre(r.refresh_token);
    ocultarSempre(r.id_token);
    return r;
  }

  const expira = (segundos: number) => new Date(Date.now() + segundos * 1000);

  return {
    enderecoDeConsentimento({ state, redirectUri }) {
      const u = new URL(api.OAUTH_CONSENTIMENTO);
      u.search = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: api.ESCOPO,
        access_type: "offline",
        prompt: "consent",
        include_granted_scopes: "true",
        state,
      }).toString();
      return u.toString();
    },

    async trocarCodigo({ codigo, redirectUri }): Promise<Tokens> {
      const r = await token(
        {
          code: codigo,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        },
        "trocar código",
      );
      if (!r.refresh_token)
        throw erroDaResposta(400, { error: "sem refresh_token" });
      return {
        acesso: r.access_token,
        renovacao: r.refresh_token,
        expiraEm: expira(r.expires_in),
        usuarioGoogle: usuarioDoIdToken(r.id_token),
      };
    },

    async renovarAcesso(renovacao): Promise<TokenDeAcesso> {
      ocultarSempre(renovacao);
      const r = await token(
        { refresh_token: renovacao, grant_type: "refresh_token" },
        "renovar acesso",
      );
      return { acesso: r.access_token, expiraEm: expira(r.expires_in) };
    },

    async revogar(renovacao): Promise<void> {
      ocultarSempre(renovacao);
      try {
        await pedir(
          api.OAUTH_REVOGAR,
          { method: "POST", body: new URLSearchParams({ token: renovacao }) },
          "revogar acesso",
        );
      } catch (erro) {
        // 400 (invalid_token): já revogado ou vencido, nada a revogar.
        if (erro instanceof ErroGoogle && erro.status === 400) return;
        throw erro;
      }
    },

    async listarLocais(acesso): Promise<Local[]> {
      const contas = await todasAsPaginas<{ name: string }>(
        api.CONTAS,
        acesso,
        "accounts",
      );
      const locais: Local[] = [];
      for (const conta of contas) {
        const doConta = await todasAsPaginas<{ name: string; title?: string }>(
          api.locais(conta.name),
          acesso,
          "locations",
          { readMask: "name,title", pageSize: "100" },
        );
        for (const l of doConta) {
          // A Business Information API devolve "locations/<id>"; a v4 quer a conta junto.
          locais.push({ id: `${conta.name}/${l.name}`, titulo: l.title ?? "" });
        }
      }
      return locais;
    },

    async listarAvaliacoes(
      acesso,
      { local, desde, pagina },
    ): Promise<PaginaDeAvaliacoes> {
      const u = new URL(api.avaliacoes(local));
      u.searchParams.set("pageSize", String(api.TAMANHO_DA_PAGINA));
      u.searchParams.set("orderBy", "updateTime desc");
      if (pagina) u.searchParams.set("pageToken", pagina);
      const r = await pedir<{
        reviews?: AvaliacaoDoGoogle[];
        nextPageToken?: string;
      }>(u.toString(), comToken(acesso), "listar avaliações");
      const todas = r.reviews ?? [];
      const novas = todas.filter((g) => dataDeAlteracao(g) >= desde);
      // Ordem decrescente: achou uma mais antiga que `desde`, as páginas seguintes também são.
      const acabou = novas.length < todas.length || !r.nextPageToken;
      return {
        avaliacoes: converterAvaliacoes(novas),
        listadas: novas.filter((g) => new Date(g.createTime) >= desde).length,
        proximaPagina: acabou ? null : r.nextPageToken!,
      };
    },

    async lerResposta(
      acesso,
      { local, avaliacao },
    ): Promise<RespostaDoDono | null> {
      const g = await pedir<AvaliacaoDoGoogle>(
        api.avaliacao(local, avaliacao),
        comToken(acesso),
        "ler resposta",
      );
      return converterResposta(g.reviewReply);
    },

    async publicarResposta(
      acesso,
      { local, avaliacao, texto },
    ): Promise<RespostaDoDono> {
      const r = await pedir<{ comment?: string; updateTime?: string }>(
        api.resposta(local, avaliacao),
        comToken(acesso, {
          method: "PUT",
          body: JSON.stringify({ comment: texto }),
        }),
        "publicar resposta",
      );
      return converterResposta(r) ?? { texto, data: new Date() };
    },
  };
}
