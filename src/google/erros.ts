// Erros do Google viram tipos próprios (02-01). A mensagem nunca repete o corpo da
// resposta do Google e passa por `redigir`, para nenhum token aparecer nela.
import { redigir } from "./redacao";

export type TipoDeErroGoogle =
  | "credencial-revogada"
  | "limite-de-uso"
  | "indisponivel"
  | "nao-encontrado"
  | "sem-permissao"
  | "inesperado";

const MENSAGENS: Record<TipoDeErroGoogle, string> = {
  "credencial-revogada":
    "O acesso ao Google foi revogado ou expirou. É preciso conectar de novo.",
  "limite-de-uso": "O limite de uso da API do Google foi atingido.",
  indisponivel: "O Google está indisponível no momento.",
  "nao-encontrado": "O Google não encontrou o recurso pedido.",
  "sem-permissao":
    "O Google negou o pedido: a API não está habilitada ou falta permissão no local.",
  inesperado: "O Google recusou o pedido.",
};

export class ErroGoogle extends Error {
  readonly tipo: TipoDeErroGoogle;
  readonly status?: number;

  constructor(tipo: TipoDeErroGoogle, detalhe?: string, status?: number) {
    super(
      redigir(detalhe ? `${MENSAGENS[tipo]} (${detalhe})` : MENSAGENS[tipo]),
    );
    this.name = "ErroGoogle";
    this.tipo = tipo;
    this.status = status;
  }

  /** Vale a pena tentar de novo mais tarde (limite de uso ou indisponível). */
  get temporario(): boolean {
    return this.tipo === "limite-de-uso" || this.tipo === "indisponivel";
  }
}

/**
 * Corpo de erro do Google: `{ error: { status, details } }` nas APIs, `{ error: "invalid_grant" }`
 * no OAuth. `details` traz o `ErrorInfo` com o `reason` (por exemplo `SERVICE_DISABLED`).
 */
type CorpoDeErro = {
  error?:
    | string
    | { status?: string; code?: number; details?: { reason?: unknown }[] };
};

/**
 * Motivos de 403 que só uma nova autorização resolve (D-014, #45). Os outros 403 (API
 * desabilitada, sem permissão no local) viram `sem-permissao` e não desconectam.
 */
const REVOGACAO_NO_403 = new Set([
  "ACCESS_TOKEN_SCOPE_INSUFFICIENT",
  "ACCESS_TOKEN_EXPIRED",
]);

function motivos(corpo: CorpoDeErro | null): string[] {
  const erro = corpo?.error;
  if (!erro || typeof erro === "string" || !Array.isArray(erro.details))
    return [];
  return erro.details
    .map((d) => d?.reason)
    .filter((r): r is string => typeof r === "string");
}

/** Converte uma resposta HTTP de erro do Google no tipo próprio. */
export function erroDaResposta(status: number, corpo: unknown): ErroGoogle {
  const c = corpo as CorpoDeErro | null;
  const erro = c?.error;
  const codigo = typeof erro === "string" ? erro : erro?.status;
  const detalhe = codigo ? `${status} ${codigo}` : String(status);

  if (codigo === "invalid_grant" || status === 401)
    return new ErroGoogle("credencial-revogada", detalhe, status);
  if (status === 429 || codigo === "RESOURCE_EXHAUSTED")
    return new ErroGoogle("limite-de-uso", detalhe, status);
  if (status === 403)
    return motivos(c).some((m) => REVOGACAO_NO_403.has(m))
      ? new ErroGoogle("credencial-revogada", detalhe, status)
      : new ErroGoogle("sem-permissao", detalhe, status);
  if (status === 404) return new ErroGoogle("nao-encontrado", detalhe, status);
  if (status >= 500) return new ErroGoogle("indisponivel", detalhe, status);
  return new ErroGoogle("inesperado", detalhe, status);
}

/** Falha de rede (sem resposta) conta como Google indisponível. */
export function erroDeRede(): ErroGoogle {
  return new ErroGoogle("indisponivel", "falha de rede");
}
