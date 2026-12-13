// Todos os endereços do Google usados pelo Mesa10, num só lugar (02-01).
// Fontes: OAuth 2.0 para aplicações de servidor web; Account Management API v1
// (contas); Business Information API v1 (locais); My Business API v4 (avaliações).

export const OAUTH_CONSENTIMENTO =
  "https://accounts.google.com/o/oauth2/v2/auth";
export const OAUTH_TOKEN = "https://oauth2.googleapis.com/token";
export const OAUTH_REVOGAR = "https://oauth2.googleapis.com/revoke";
// `openid` só traz o id do usuário Google (`sub`), sem e-mail nem nome (D-019, D-005).
export const ESCOPO = "openid https://www.googleapis.com/auth/business.manage";

export const CONTAS =
  "https://mybusinessaccountmanagement.googleapis.com/v1/accounts";

/** Locais de uma conta ("accounts/123"). */
export function locais(conta: string): string {
  return `https://mybusinessbusinessinformation.googleapis.com/v1/${conta}/locations`;
}

/** Avaliações de um local ("accounts/123/locations/456"). */
export function avaliacoes(local: string): string {
  return `https://mybusiness.googleapis.com/v4/${local}/reviews`;
}

/** Uma avaliação. */
export function avaliacao(local: string, id: string): string {
  return `${avaliacoes(local)}/${encodeURIComponent(id)}`;
}

/** Resposta do dono a uma avaliação (PUT publica, é o `updateReply`). */
export function resposta(local: string, id: string): string {
  return `${avaliacao(local, id)}/reply`;
}

/** Avaliações por página (máximo aceito pela API v4: 50). */
export const TAMANHO_DA_PAGINA = 50;
