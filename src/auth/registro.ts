// Única saída de log da autenticação. Nenhum log leva o e-mail completo (01-04, D-005):
// todo texto passa pela limpeza de dados pessoais e pela redação de tokens antes de sair.
import { redigir, redigirValor } from "../google/redacao";
import { limparDadosPessoais, mascararEmail } from "../logs/limpeza";

// Os e-mails saem mascarados (01-04); tokens e campos pessoais, ocultos (05-02, #26).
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
  saida(`[mesa10:auth] ${mascararEmail(redigir(evento))}${corpo}`);
}
