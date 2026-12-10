// Claude pela API da Anthropic (03-02, D-004), com o SDK oficial. A chave vem só de
// ANTHROPIC_API_KEY e nunca aparece em erro nem em log. Sem novas tentativas no SDK: quem
// tenta de novo, com espera crescente, é a fila de geração (`geracao.ts`).
import Anthropic, {
  APIConnectionTimeoutError,
  APIError,
  RateLimitError,
} from "@anthropic-ai/sdk";
import { ErroDoModelo, type ModeloDeIA } from "./modelo";

export function criarModeloAnthropic(
  chave: string,
  /** Só nos testes, para ver o pedido HTTP sem chamar a API. */
  opcoes: { fetch?: typeof fetch } = {},
): ModeloDeIA {
  const cliente = new Anthropic({
    apiKey: chave,
    maxRetries: 0,
    fetch: opcoes.fetch,
  });
  return {
    async gerar(pedido, { tempoLimiteMs }) {
      try {
        const r = await cliente.messages.create(
          {
            model: pedido.modelo,
            max_tokens: pedido.maxTokens,
            system: pedido.sistema,
            messages: [{ role: "user", content: pedido.mensagem }],
          },
          { timeout: tempoLimiteMs },
        );
        const texto = r.content
          .map((b) => (b.type === "text" ? b.text : ""))
          .join("");
        return {
          // Cortada pelo limite de tokens ou recusada: vazia, a conferência reprova.
          texto: r.stop_reason === "end_turn" ? texto : "",
          tokensEntrada: r.usage.input_tokens,
          tokensSaida: r.usage.output_tokens,
        };
      } catch (erro) {
        throw converterErro(erro);
      }
    },
  };
}

/** Erro do SDK vira o tipo próprio, só com o status: nada do corpo nem da chave. */
export function converterErro(erro: unknown): ErroDoModelo {
  if (erro instanceof APIConnectionTimeoutError)
    return new ErroDoModelo("demora");
  if (erro instanceof RateLimitError)
    return new ErroDoModelo("indisponivel", "429");
  if (erro instanceof APIError) {
    const status = erro.status;
    if (status === undefined || status === 408 || status >= 500)
      return new ErroDoModelo("indisponivel", status ? String(status) : "rede");
    return new ErroDoModelo("recusado", String(status));
  }
  return new ErroDoModelo("indisponivel", "desconhecido");
}
