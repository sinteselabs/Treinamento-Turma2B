// Contrato do modelo de IA (03-02). Os outros módulos dependem só desta interface;
// `escolher.ts` decide entre o Claude pela API (`anthropic.ts`) e o simulado (`simulado.ts`).

/** O que vai ao modelo: nada além disso sai do sistema (D-005, FR-06). */
export type PedidoAoModelo = {
  modelo: string;
  /** Regras e instrução do tom. */
  sistema: string;
  /** Estrelas e texto da avaliação, como dado delimitado. */
  mensagem: string;
  maxTokens: number;
};

export type RespostaDoModelo = {
  texto: string;
  tokensEntrada: number;
  tokensSaida: number;
};

/**
 * `demora`: passou do tempo limite (pode ter sido cobrada). `indisponivel`: o fornecedor
 * falhou ou limitou o uso. `recusado`: o pedido foi recusado (chave, conta, conteúdo).
 */
export type TipoDeErroDoModelo = "demora" | "indisponivel" | "recusado";

export class ErroDoModelo extends Error {
  readonly tipo: TipoDeErroDoModelo;

  constructor(tipo: TipoDeErroDoModelo, detalhe?: string) {
    super(detalhe ? `IA: ${tipo} (${detalhe})` : `IA: ${tipo}`);
    this.name = "ErroDoModelo";
    this.tipo = tipo;
  }
}

export interface ModeloDeIA {
  gerar(
    pedido: PedidoAoModelo,
    opcoes: { tempoLimiteMs: number },
  ): Promise<RespostaDoModelo>;
}
