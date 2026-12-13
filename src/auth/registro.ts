// Única saída de log da autenticação. Nenhum log leva e-mail, nem mascarado (#57, D-005):
// todo texto passa pela limpeza de dados pessoais e pela redação de tokens antes de sair.
import { redigir, redigirValor } from "../google/redacao";
import { limparDadosPessoais, ocultarEmails } from "../logs/limpeza";

// O mascaramento serve às telas (01-04); nos logs, e-mails, tokens e campos pessoais
// saem ocultos (05-02, #26, #57).
export { mascararEmail, mascararEmails } from "../logs/limpeza";

export type Saida = (linha: string) => void;

/** Escreve um evento da autenticação, com os e-mails mascarados. */
export function registrar(
  evento: string,
  dados?: Record<string, unknown>,
  saida: Saida = (linha) => console.info(linha),
): void {
  const corpo = dados
    ? ` ${JSON.stringify(limparDadosPessoais(redigirValor(dados)))}`
    : "";
  saida(`[mesa10:auth] ${ocultarEmails(redigir(evento))}${corpo}`);
}
