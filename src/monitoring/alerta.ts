// Alertas de falha para a equipe (05-03b, #28, Q-04): tarefas agendadas que quebraram e
// IA que falhou. Sempre uma linha "[mesa10:alerta]" no log, já limpa de dados pessoais e de
// tokens (src/logs/limpeza.ts e src/google/redacao.ts); com MESA10_ALERTA_WEBHOOK, também
// um POST ao canal de chat, com tempo limite curto. Nunca rejeita: um alerta que não saiu
// não derruba quem chamou.
// A escrita no console fica em src/ai/registro.ts, uma das saídas de log revisadas (#26);
// este módulo só junta o registro e o envio, e espera o envio terminar.
import { alertarEquipe } from "../ai/registro";
import { alertasEnviados } from "./webhook";

export type DadosDoAlerta = Record<string, string | number | boolean | null>;

/**
 * Registra o alerta e espera o envio ao webhook (e os outros alertas em andamento, como os
 * avisos de teto da IA). Passe só ids, contagens e o tipo do erro, nunca a mensagem.
 */
export async function enviarAlerta(
  evento: string,
  dados?: DadosDoAlerta,
): Promise<void> {
  alertarEquipe(evento, dados);
  await alertasEnviados();
}

/** O tipo de um erro, sem a mensagem (ela pode trazer detalhe da configuração). */
export function tipoDoErro(erro: unknown): string {
  return erro instanceof Error ? erro.name : "desconhecido";
}

export { alertasEnviados };
