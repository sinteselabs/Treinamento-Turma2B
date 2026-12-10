// Custo de IA (03-02, 03-04): calculado dos tokens e do preço por milhão, em dólares.
import type { PedidoAoModelo } from "./modelo";

export type Precos = { precoEntradaUsd: number; precoSaidaUsd: number };

/** Seis casas, como a coluna `uso_ia.custo`; arredonda para cima (nunca subestima). */
const seisCasas = (v: number) => Math.ceil(Math.round(v * 1e9) / 1e3) / 1e6;

export function custoDaChamada(
  tokensEntrada: number,
  tokensSaida: number,
  { precoEntradaUsd, precoSaidaUsd }: Precos,
): number {
  return seisCasas(
    (tokensEntrada * precoEntradaUsd + tokensSaida * precoSaidaUsd) / 1e6,
  );
}

/**
 * O maior custo provável de um pedido, reservado antes da chamada (03-04): entrada contada
 * com folga (2 caracteres por token, o português costuma dar mais) e a saída inteira.
 */
export function estimarCusto(pedido: PedidoAoModelo, precos: Precos): number {
  const entrada = Math.ceil(
    (pedido.sistema.length + pedido.mensagem.length) / 2,
  );
  return custoDaChamada(entrada, pedido.maxTokens, precos);
}
