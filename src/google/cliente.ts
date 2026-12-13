// Contrato do único módulo que conversa com o Google (02-01). Os outros módulos (02-02,
// 02-03, 02-04 e 03-03) dependem só desta interface; `escolher.ts` decide entre o
// cliente real (`cliente-real.ts`) e o simulado (`simulado.ts`).

/** Tokens recebidos na troca do código de consentimento. Nunca vão para log. */
export type Tokens = {
  acesso: string;
  renovacao: string;
  expiraEm: Date;
  /**
   * Id do usuário Google que autorizou (o `sub` do OpenID), ou null se o Google não o
   * mandou. A autorização é por usuário Google: serve para saber quando revogar (D-019).
   */
  usuarioGoogle: string | null;
};

/** Token de acesso renovado a partir do token de renovação. */
export type TokenDeAcesso = {
  acesso: string;
  expiraEm: Date;
};

/** Um perfil (local) do Google Business Profile. `id` é "accounts/<conta>/locations/<local>". */
export type Local = {
  id: string;
  titulo: string;
};

/**
 * Avaliação convertida: só o que o Mesa10 guarda (D-005). Sem e-mail, foto ou qualquer
 * outro dado do autor além do nome exibido.
 */
export type Avaliacao = {
  id: string;
  nomeExibido: string;
  estrelas: 1 | 2 | 3 | 4 | 5;
  texto: string;
  data: Date;
  respondidaPeloDono: boolean;
};

export type PaginaDeAvaliacoes = {
  avaliacoes: Avaliacao[];
  /**
   * Quantas o Google listou nesta página criadas desde a data, antes da conversão. Pode ser
   * maior que as criadas desde a data em `avaliacoes`: a conversão descarta as que vêm sem
   * nota (#44). Uma avaliação antiga editada há pouco vem na página, mas não conta.
   */
  listadas: number;
  /** Passe em `pagina` para buscar a próxima; null quando não há mais nada desde a data. */
  proximaPagina: string | null;
};

export type RespostaDoDono = {
  texto: string;
  data: Date;
};

export type ReferenciaDeAvaliacao = {
  /** Id do local, como em `Local.id`. */
  local: string;
  /** Id da avaliação, como em `Avaliacao.id`. */
  avaliacao: string;
};

export interface ClienteGoogle {
  /** Endereço da tela de consentimento OAuth. `state` vem de quem chama (proteção CSRF). */
  enderecoDeConsentimento(p: { state: string; redirectUri: string }): string;
  /** Troca o código devolvido pelo consentimento por tokens. */
  trocarCodigo(p: { codigo: string; redirectUri: string }): Promise<Tokens>;
  /** Renova o token de acesso. Credencial revogada lança `ErroGoogle` "credencial-revogada". */
  renovarAcesso(tokenDeRenovacao: string): Promise<TokenDeAcesso>;
  /** Todos os locais de todas as contas a que o dono tem acesso. */
  listarLocais(tokenDeAcesso: string): Promise<Local[]>;
  /**
   * Uma página de avaliações do local criadas ou alteradas desde `desde`, das mais
   * recentes para as mais antigas.
   */
  listarAvaliacoes(
    tokenDeAcesso: string,
    p: { local: string; desde: Date; pagina?: string },
  ): Promise<PaginaDeAvaliacoes>;
  /** A resposta do dono já publicada, ou null. */
  lerResposta(
    tokenDeAcesso: string,
    p: ReferenciaDeAvaliacao,
  ): Promise<RespostaDoDono | null>;
  /**
   * Revoga no Google a autorização que o dono deu ao Mesa10 (05-02, ao excluir o
   * estabelecimento). Token já inválido ou revogado não é erro: não há o que revogar.
   */
  revogar(tokenDeRenovacao: string): Promise<void>;
  /** Publica (ou substitui) a resposta do dono. */
  publicarResposta(
    tokenDeAcesso: string,
    p: ReferenciaDeAvaliacao & { texto: string },
  ): Promise<RespostaDoDono>;
}

/** Percorre todas as páginas de `listarAvaliacoes` desde a data. */
export async function todasAsAvaliacoesDesde(
  cliente: ClienteGoogle,
  tokenDeAcesso: string,
  p: { local: string; desde: Date },
): Promise<Avaliacao[]> {
  const todas: Avaliacao[] = [];
  let pagina: string | undefined;
  do {
    const r = await cliente.listarAvaliacoes(tokenDeAcesso, { ...p, pagina });
    todas.push(...r.avaliacoes);
    pagina = r.proximaPagina ?? undefined;
  } while (pagina);
  return todas;
}
