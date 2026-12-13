// Saída de log da IA (03-02, 03-04). Só ids, contagens e motivos: nunca o texto da
// avaliação, o nome do autor, a resposta ou a chave da API. Mesmo assim, tudo passa pela
// redação de tokens e pela limpeza de dados pessoais (05-02, #26).
import { redigir, redigirValor } from "../google/redacao";
import { limparDadosPessoais, ocultarEmails } from "../logs/limpeza";

export type Saida = (linha: string) => void;

const linha = (prefixo: string, evento: string, dados?: object) =>
  `${prefixo} ${ocultarEmails(redigir(evento))}${
    dados ? ` ${JSON.stringify(limparDadosPessoais(redigirValor(dados)))}` : ""
  }`;

export function registrarIA(
  evento: string,
  dados?: Record<string, string | number | boolean | null>,
  saida: Saida = (l) => console.info(l),
): void {
  saida(linha("[mesa10:ia]", evento, dados));
}

/**
 * Alerta para a equipe do dono do sistema (03-04). Até existir o envio de e-mail (D-007),
 * é um registro de alerta no log da Vercel, fácil de filtrar por "[mesa10:alerta]".
 */
export function alertarEquipe(
  evento: string,
  dados?: Record<string, string | number | boolean | null>,
  saida: Saida = (l) => console.warn(l),
): void {
  saida(linha("[mesa10:alerta]", evento, dados));
}
