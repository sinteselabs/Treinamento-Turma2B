// Conferência da saída do modelo antes de guardar (03-02). Saída reprovada conta como
// falha da geração: a avaliação continua pendente e é tentada de novo. Também é a defesa
// contra uma avaliação que tenta mandar no modelo: o formato guardado nunca muda.
import { MARCADOR_DE_NOME } from "./pedido";

/** Tamanho máximo aceito (o pedido pede menos; a resposta do Google aceita bem mais). */
export const TAMANHO_MAXIMO = 1000;

export type MotivoDeReprovacao = "vazia" | "longa" | "marcador" | "formato";

export type Conferencia =
  { ok: true; texto: string } | { ok: false; motivo: MotivoDeReprovacao };

export function conferirSaida(saida: string): Conferencia {
  const texto = saida.trim();
  if (!texto) return { ok: false, motivo: "vazia" };
  if (texto.length > TAMANHO_MAXIMO) return { ok: false, motivo: "longa" };
  // Só [nome] entre colchetes; nada de {{ }}, < > ou outro marcador.
  const colchetes = texto.match(/\[[^\]]*\]?/g) ?? [];
  if (colchetes.some((m) => m !== MARCADOR_DE_NOME))
    return { ok: false, motivo: "marcador" };
  if (/[{}<>]/.test(texto)) return { ok: false, motivo: "marcador" };
  // Markdown ou uma resposta em formato de dado (JSON, código) não é uma resposta pública.
  if (/```|^\s*#|^\s*[-*]\s/m.test(texto))
    return { ok: false, motivo: "formato" };
  return { ok: true, texto };
}
