// Conversão da avaliação do Google para o formato do Mesa10 (02-01, D-005). Só os campos
// listados em `Avaliacao` são copiados; o resto do autor (foto, e-mail, qualquer campo novo)
// nunca sai daqui. E-mails escritos no nome ou no texto também são descartados.
import type { Avaliacao, RespostaDoDono } from "./cliente";

/** Avaliação como vem da API v4 (`accounts.locations.reviews`). */
export type AvaliacaoDoGoogle = {
  name?: string;
  reviewId: string;
  reviewer?: { displayName?: string; isAnonymous?: boolean } & Record<
    string,
    unknown
  >;
  starRating?: string;
  comment?: string;
  createTime: string;
  updateTime?: string;
  reviewReply?: { comment?: string; updateTime?: string };
} & Record<string, unknown>;

const ESTRELAS: Record<string, Avaliacao["estrelas"]> = {
  ONE: 1,
  TWO: 2,
  THREE: 3,
  FOUR: 4,
  FIVE: 5,
};

const EMAIL = /[^\s@"'<>(),;:]+@[^\s@"'<>(),;:]+\.[^\s@"'<>(),;:]+/g;
export const EMAIL_REMOVIDO = "[e-mail removido]";

/** Descarta qualquer e-mail escrito no texto. */
export function semEmail(texto: string): string {
  return texto.replace(EMAIL, EMAIL_REMOVIDO);
}

/** Nome exibido quando o autor é anônimo ou não tem nome. */
export const AUTOR_ANONIMO = "Anônimo";

export function converterAvaliacao(g: AvaliacaoDoGoogle): Avaliacao {
  const nome = g.reviewer?.isAnonymous
    ? ""
    : semEmail(g.reviewer?.displayName ?? "").trim();
  return {
    id: g.reviewId,
    nomeExibido: nome && nome !== EMAIL_REMOVIDO ? nome : AUTOR_ANONIMO,
    estrelas: ESTRELAS[g.starRating ?? ""] ?? 1,
    texto: semEmail(g.comment ?? ""),
    data: new Date(g.createTime),
    respondidaPeloDono: Boolean(g.reviewReply?.comment),
  };
}

/** Data usada no filtro "desde": a avaliação editada volta a contar como nova. */
export function dataDeAlteracao(g: AvaliacaoDoGoogle): Date {
  return new Date(g.updateTime ?? g.createTime);
}

export function converterResposta(
  r: AvaliacaoDoGoogle["reviewReply"],
): RespostaDoDono | null {
  if (!r?.comment) return null;
  return { texto: r.comment, data: new Date(r.updateTime ?? Date.now()) };
}
