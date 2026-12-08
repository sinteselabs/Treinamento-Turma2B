// Contrato do provedor de autenticação (D-007). Duas implementações:
// provedor-supabase.ts (Supabase Auth, link por e-mail) e provedor-simulado.ts
// (desenvolvimento e testes, nunca em produção). O resto do sistema só vê este contrato.

export type Cookie = { name: string; value: string };

export type OpcoesDeCookie = {
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: "lax" | "strict" | "none" | boolean;
  path?: string;
  maxAge?: number;
  expires?: Date;
  domain?: string;
};

/** Os cookies da requisição e da resposta. No Next, vem de cookies() (src/auth/sessao.ts). */
export interface PoteDeCookies {
  getAll(): Cookie[];
  set(name: string, value: string, options?: OpcoesDeCookie): void;
}

export type UsuarioDoProvedor = {
  /** Id no provedor; vira usuarios.id (D-009). */
  id: string;
  email: string;
  /** Nome informado ao criar a conta, quando o provedor o devolve. */
  nome?: string;
};

export type PedidoDeLink = {
  email: string;
  criarConta: boolean;
  nome?: string;
  /** Endereço de /auth/confirmar, para onde o link leva. */
  urlDeRetorno: string;
};

export class ErroDoProvedor extends Error {
  constructor(
    readonly motivo: "limite" | "falha",
    mensagem: string,
  ) {
    super(mensagem);
    this.name = "ErroDoProvedor";
  }
}

export interface ProvedorDeAutenticacao {
  readonly tipo: "supabase" | "simulado";
  /** Envia o link de entrada por e-mail. Lança ErroDoProvedor se não conseguir. */
  enviarLink(pote: PoteDeCookies, pedido: PedidoDeLink): Promise<void>;
  /** Abre a sessão a partir dos parâmetros do link. null se o link não vale. */
  confirmar(
    pote: PoteDeCookies,
    parametros: URLSearchParams,
  ): Promise<UsuarioDoProvedor | null>;
  /** O usuário da sessão atual, ou null se não há sessão válida. */
  usuario(pote: PoteDeCookies): Promise<UsuarioDoProvedor | null>;
  /** Encerra a sessão. */
  sair(pote: PoteDeCookies): Promise<void>;
}

/** Nome do cookie de sessão do provedor simulado. */
export const COOKIE_SIMULADO = "mesa10-sessao";

/** Há algum cookie de sessão? Só uma checagem otimista, para o proxy. */
export function temCookieDeSessao(nomes: string[]): boolean {
  return nomes.some(
    (n) => n === COOKIE_SIMULADO || /^sb-.+-auth-token(\.\d+)?$/.test(n),
  );
}
