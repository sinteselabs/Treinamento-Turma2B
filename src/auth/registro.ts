// Única saída de log da autenticação. Nenhum log leva o e-mail completo (01-04, D-005):
// todo texto passa por mascararEmails antes de sair.

const EMAIL_EM_TEXTO =
  /([^\s@"'<>(),;:]+)@([^\s@"'<>(),;:]+\.[^\s@"'<>(),;:]+)/g;

/** "pessoa@exemplo.com" vira "p***@exemplo.com". */
export function mascararEmail(email: string): string {
  return email.replace(EMAIL_EM_TEXTO, (_, local: string, dominio: string) => {
    return `${local.slice(0, 1)}***@${dominio}`;
  });
}

/** Mascara e-mails em qualquer texto, inclusive dentro de objetos e listas. */
export function mascararEmails(valor: unknown): unknown {
  if (typeof valor === "string") return mascararEmail(valor);
  if (Array.isArray(valor)) return valor.map(mascararEmails);
  if (valor && typeof valor === "object") {
    return Object.fromEntries(
      Object.entries(valor).map(([k, v]) => [k, mascararEmails(v)]),
    );
  }
  return valor;
}

export type Saida = (linha: string) => void;

/** Escreve um evento da autenticação, com os e-mails mascarados. */
export function registrar(
  evento: string,
  dados?: Record<string, unknown>,
  saida: Saida = (linha) => console.info(linha),
): void {
  const corpo = dados ? ` ${JSON.stringify(mascararEmails(dados))}` : "";
  saida(`[mesa10:auth] ${mascararEmail(evento)}${corpo}`);
}
