// Qual cliente do Google usar, no mesmo padrão de `src/auth/escolher.ts`. Com
// MESA10_GOOGLE=simulado, o simulado; com MESA10_GOOGLE=real, ou com GOOGLE_CLIENT_ID e
// GOOGLE_CLIENT_SECRET, o real; fora de produção, sem eles, o simulado. O simulado é
// recusado em produção (VERCEL_ENV=production, ou NODE_ENV=production sem pedido explícito).
import type { ClienteGoogle } from "./cliente";
import { configuracaoGoogle, criarClienteReal } from "./cliente-real";
import { criarGoogleSimulado, type ClienteGoogleSimulado } from "./simulado";

type Global = { __mesa10GoogleSimulado?: ClienteGoogleSimulado };

const CONFIGURE =
  "Configure GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET para usar o Google.";

/** Um só simulado por processo, para o estado sobreviver entre requisições. */
function simulado(): ClienteGoogleSimulado {
  const g = globalThis as Global;
  g.__mesa10GoogleSimulado ??= criarGoogleSimulado();
  return g.__mesa10GoogleSimulado;
}

export function tipoDeClienteGoogle(
  env: Record<string, string | undefined> = process.env,
): "real" | "simulado" {
  const pedido = env.MESA10_GOOGLE;
  if (pedido === "simulado") {
    if (env.VERCEL_ENV === "production") {
      throw new Error("MESA10_GOOGLE=simulado não pode ser usado em produção.");
    }
    return "simulado";
  }
  if (pedido === "real" || configuracaoGoogle(env)) return "real";
  if (env.NODE_ENV !== "production") return "simulado";
  throw new Error(CONFIGURE);
}

export function clienteGoogle(
  env: Record<string, string | undefined> = process.env,
): ClienteGoogle {
  if (tipoDeClienteGoogle(env) === "simulado") return simulado();
  const configuracao = configuracaoGoogle(env);
  if (!configuracao) throw new Error(CONFIGURE);
  return criarClienteReal(configuracao);
}

/** O simulado em uso, ou null quando o cliente é o real (para a tela de consentimento simulada). */
export function googleSimuladoAtivo(
  env: Record<string, string | undefined> = process.env,
): ClienteGoogleSimulado | null {
  return tipoDeClienteGoogle(env) === "simulado" ? simulado() : null;
}
