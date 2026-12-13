// Envio de alertas a um webhook de chat (05-03b, #28). Opcional: só com
// MESA10_ALERTA_WEBHOOK. O corpo {"text": "..."} é aceito pelo Slack, pelo Discord (URL
// terminada em /slack) e pelo Google Chat. O envio nunca derruba quem chamou: erro, recusa
// ou demora viram só a chamada de `aoFalhar`, com o tipo do erro.
// A URL do webhook é um segredo (traz o token do canal): não vai a log nem a mensagem.

/** Tempo máximo de cada envio. */
export const LIMITE_DO_WEBHOOK_MS = 3000;

/** Envios em andamento, para a rota esperar por eles antes de responder. */
const pendentes = new Set<Promise<void>>();

export function urlDoWebhook(): string | undefined {
  return process.env.MESA10_ALERTA_WEBHOOK?.trim() || undefined;
}

async function postar(
  url: string,
  texto: string,
  aoFalhar: (tipo: string) => void,
): Promise<void> {
  let falha: string | undefined;
  try {
    const resposta = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: texto }),
      signal: AbortSignal.timeout(LIMITE_DO_WEBHOOK_MS),
    });
    if (!resposta.ok) falha = `HTTP ${resposta.status}`;
  } catch (erro) {
    falha = erro instanceof Error ? erro.name : "desconhecido";
  }
  if (falha === undefined) return;
  // Fora do try do envio: `aoFalhar` roda uma vez só, e um erro dele não rejeita a
  // promessa (quem chama costuma usar `void`, e a rejeição ficaria sem tratamento).
  try {
    aoFalhar(falha);
  } catch {
    // Sem mais nada a fazer: o próprio aviso de falha falhou.
  }
}

/** Posta o texto no webhook, se houver um; a promessa nunca é rejeitada. */
export function avisarWebhook(
  texto: string,
  aoFalhar: (tipo: string) => void = () => {},
): Promise<void> {
  const url = urlDoWebhook();
  if (!url) return Promise.resolve();
  const envio = postar(url, texto, aoFalhar).finally(() =>
    pendentes.delete(envio),
  );
  pendentes.add(envio);
  return envio;
}

/** Espera os envios em andamento (cada um tem o seu tempo limite). */
export async function alertasEnviados(): Promise<void> {
  await Promise.all([...pendentes]);
}
