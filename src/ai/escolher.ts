// Qual modelo usar, no mesmo padrão de `src/google/escolher.ts`. Com MESA10_IA=simulado, o
// simulado; com MESA10_IA=real, ou com ANTHROPIC_API_KEY, o Claude pela API; fora de
// produção, sem a chave, o simulado. O simulado é recusado em produção.
import { criarModeloAnthropic } from "./anthropic";
import type { ModeloDeIA } from "./modelo";
import { criarModeloSimulado, type ModeloSimulado } from "./simulado";

type Global = { __mesa10ModeloSimulado?: ModeloSimulado };
type Ambiente = Record<string, string | undefined>;

const CONFIGURE = "Configure ANTHROPIC_API_KEY para gerar respostas com a IA.";

function simulado(): ModeloSimulado {
  const g = globalThis as Global;
  g.__mesa10ModeloSimulado ??= criarModeloSimulado();
  return g.__mesa10ModeloSimulado;
}

export function tipoDeModelo(env: Ambiente = process.env): "real" | "simulado" {
  const pedido = env.MESA10_IA;
  const chave = env.ANTHROPIC_API_KEY?.trim();
  if (pedido === "simulado") {
    if (env.VERCEL_ENV === "production")
      throw new Error("MESA10_IA=simulado não pode ser usado em produção.");
    return "simulado";
  }
  if (pedido === "real" || chave) return "real";
  if (env.NODE_ENV !== "production") return "simulado";
  throw new Error(CONFIGURE);
}

export function modeloDeIA(env: Ambiente = process.env): ModeloDeIA {
  if (tipoDeModelo(env) === "simulado") return simulado();
  const chave = env.ANTHROPIC_API_KEY?.trim();
  if (!chave) throw new Error(CONFIGURE);
  return criarModeloAnthropic(chave);
}
