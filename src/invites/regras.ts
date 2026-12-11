// Regras do convite (05-01) que não dependem de banco: código do link, validade e o que a
// pessoa que abre o link pode fazer.

/**
 * Validade do convite, contada do último envio. PROVISÓRIO: o prazo depende do cliente
 * (ponto 19); 7 dias é o valor deduzido.
 */
export const VALIDADE_DO_CONVITE_DIAS = 7;

const VALIDADE_MS = VALIDADE_DO_CONVITE_DIAS * 24 * 60 * 60 * 1000;

export type Situacao = "pendente" | "aceito" | "expirado";

// O código do link é o id do convite: um UUID v4 de gen_random_uuid(), com 122 bits
// aleatórios.
const CODIGO =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function codigoValido(codigo: string): boolean {
  return CODIGO.test(codigo);
}

/** Convites enviados neste instante ou antes dele já venceram. */
export function limiteDeValidade(agora: Date): Date {
  return new Date(agora.getTime() - VALIDADE_MS);
}

export function venceu(enviadoEm: Date, agora: Date): boolean {
  return enviadoEm.getTime() <= limiteDeValidade(agora).getTime();
}

export type Visitante = {
  /** E-mail da sessão aberta. */
  email: string;
  /** Já está em `usuarios`. */
  temConta: boolean;
} | null;

export type Passo =
  | "link-invalido"
  | "usado"
  | "expirado"
  | "entrar"
  | "outro-email"
  | "informar-nome"
  | "aceitar";

/** O próximo passo de quem abriu o link. Só a conta com o e-mail convidado aceita. */
export function passoDoConvite(
  convite: { email: string; situacao: Situacao } | null,
  visitante: Visitante,
): Passo {
  if (!convite) return "link-invalido";
  if (convite.situacao === "aceito") return "usado";
  if (convite.situacao === "expirado") return "expirado";
  if (!visitante) return "entrar";
  if (visitante.email.toLowerCase() !== convite.email.toLowerCase())
    return "outro-email";
  return visitante.temConta ? "aceitar" : "informar-nome";
}
