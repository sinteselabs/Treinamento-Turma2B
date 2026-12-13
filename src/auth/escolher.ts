// Qual provedor de autenticação usar. Com SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY, o
// Supabase; em desenvolvimento sem elas, ou com MESA10_AUTH=simulado, o simulado.
// O simulado é recusado em toda a Vercel (VERCEL_ENV=production ou preview, #42): a caixa
// de entrada simulada deixaria qualquer um com a URL ler os links de entrada.
import type { ProvedorDeAutenticacao } from "./provedor";
import {
  configuracaoSupabase,
  criarProvedorSupabase,
} from "./provedor-supabase";
import {
  criarProvedorSimulado,
  type ProvedorSimulado,
} from "./provedor-simulado";

type Global = { __mesa10ProvedorSimulado?: ProvedorSimulado };

/** Um só provedor simulado por processo, para a caixa de entrada sobreviver entre requisições. */
function simulado(): ProvedorSimulado {
  const g = globalThis as Global;
  g.__mesa10ProvedorSimulado ??= criarProvedorSimulado();
  return g.__mesa10ProvedorSimulado;
}

export function tipoDeProvedor(
  env: Record<string, string | undefined> = process.env,
): "supabase" | "simulado" {
  const pedido = env.MESA10_AUTH;
  if (pedido === "simulado") {
    if (env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview") {
      throw new Error(
        "MESA10_AUTH=simulado não pode ser usado em produção nem em preview.",
      );
    }
    return "simulado";
  }
  if (
    pedido === "supabase" ||
    (env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY)
  )
    return "supabase";
  if (env.NODE_ENV !== "production") return "simulado";
  throw new Error(
    "Configure SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY (veja .env.example).",
  );
}

export function provedorDeAutenticacao(): ProvedorDeAutenticacao {
  if (tipoDeProvedor() === "simulado") return simulado();
  const configuracao = configuracaoSupabase();
  if (!configuracao) {
    throw new Error(
      "Configure SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY (veja .env.example).",
    );
  }
  return criarProvedorSupabase(configuracao);
}

/** A caixa de entrada simulada, ou null quando o provedor é o Supabase. */
export function provedorSimuladoAtivo(): ProvedorSimulado | null {
  return tipoDeProvedor() === "simulado" ? simulado() : null;
}
