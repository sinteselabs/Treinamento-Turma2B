// Validação dos campos de "Entrar e criar conta" (01-04). Roda no servidor; as mensagens
// aparecem ao lado do campo.

export type Modo = "entrar" | "criar";
export type ErrosDeEntrada = { nome?: string; email?: string; geral?: string };
export type DadosDeEntrada = { nome: string; email: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const LIMITE_NOME = 120;
export const LIMITE_EMAIL = 254;

/** E-mail sem espaços nas pontas e em minúsculas, como fica guardado. */
export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Devolve os erros por campo; objeto vazio quando está tudo certo. */
export function validarEntrada(
  modo: Modo,
  { nome, email }: DadosDeEntrada,
): ErrosDeEntrada {
  const erros: ErrosDeEntrada = {};
  const emailLimpo = email.trim();
  if (!emailLimpo) erros.email = "Digite seu e-mail.";
  else if (emailLimpo.length > LIMITE_EMAIL || !EMAIL.test(emailLimpo))
    erros.email = "Digite um e-mail completo, como nome@exemplo.com.";

  if (modo === "criar") {
    const nomeLimpo = nome.trim();
    if (!nomeLimpo) erros.nome = "Digite seu nome.";
    else if (nomeLimpo.length > LIMITE_NOME)
      erros.nome = `O nome pode ter até ${LIMITE_NOME} caracteres.`;
  }
  return erros;
}

export function temErros(erros: ErrosDeEntrada): boolean {
  return Object.keys(erros).length > 0;
}
