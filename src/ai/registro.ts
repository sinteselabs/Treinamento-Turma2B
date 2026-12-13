// Saída de log da IA (03-02, 03-04). Só ids, contagens e motivos: nunca o texto da
// avaliação, o nome do autor, a resposta ou a chave da API. Mesmo assim, tudo passa pela
// redação de tokens e pela limpeza de dados pessoais (05-02, #26).
import { redigir, redigirValor } from "../google/redacao";
import { limparDadosPessoais, ocultarEmails } from "../logs/limpeza";
import { avisarWebhook } from "../monitoring/webhook";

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
 * Alerta para a equipe do dono do sistema (03-04, 05-03b). Sempre um registro no log da
 * Vercel, fácil de filtrar por "[mesa10:alerta]"; com MESA10_ALERTA_WEBHOOK, a mesma linha
 * já limpa vai também ao canal de chat da equipe (src/monitoring/webhook.ts). Quem precisa
 * esperar o envio usa `enviarAlerta` (src/monitoring/alerta.ts).
 */
export function alertarEquipe(
  evento: string,
  dados?: Record<string, string | number | boolean | null>,
  saida: Saida = (l) => console.warn(l),
): void {
  const texto = linha("[mesa10:alerta]", evento, dados);
  saida(texto);
  void avisarWebhook(texto, (tipo) =>
    saida(
      linha("[mesa10:alerta]", "envio do alerta ao webhook falhou", { tipo }),
    ),
  );
}
