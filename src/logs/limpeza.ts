// Limpeza de dados pessoais nos logs (05-02c, #26, D-005). Toda saída de log do Mesa10
// (auth, Google e IA) passa por aqui, além da redação de tokens de src/google/redacao.ts:
// nenhum e-mail sai, nem mascarado (#57: o domínio sozinho pode identificar a pessoa), e
// campos de nome, de e-mail, de texto de avaliação ou de resposta saem ocultos, mesmo que
// alguém os passe ao log por engano. O mascaramento fica para as telas, que mostram à
// própria pessoa o e-mail dela.

const EMAIL_EM_TEXTO =
  /([^\s@"'<>(),;:]+)@([^\s@"'<>(),;:]+\.[^\s@"'<>(),;:]+)/g;

/** "pessoa@exemplo.com" vira "p***@exemplo.com". */
export function mascararEmail(texto: string): string {
  return texto.replace(EMAIL_EM_TEXTO, (_, local: string, dominio: string) => {
    return `${local.slice(0, 1)}***@${dominio}`;
  });
}

/** Troca qualquer e-mail num texto de log por "[e-mail oculto]". */
export function ocultarEmails(texto: string): string {
  return texto.replace(EMAIL_EM_TEXTO, "[e-mail oculto]");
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

/** Campos cujo valor é dado pessoal ou texto livre de pessoas: nunca vão ao log. */
const CAMPOS_PESSOAIS =
  /^(nome|nomes?Autor|nomeExibido|autor|reviewer|displayName|e-?mail|para|texto|comment|comentario|resposta)$/i;

const OCULTO = "[oculto]";

/** Oculta os campos pessoais e os e-mails, em qualquer profundidade. */
export function limparDadosPessoais(valor: unknown): unknown {
  if (typeof valor === "string") return ocultarEmails(valor);
  if (Array.isArray(valor)) return valor.map(limparDadosPessoais);
  if (valor && typeof valor === "object") {
    return Object.fromEntries(
      Object.entries(valor).map(([k, v]) => [
        k,
        CAMPOS_PESSOAIS.test(k) ? OCULTO : limparDadosPessoais(v),
      ]),
    );
  }
  return valor;
}
