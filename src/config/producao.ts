// Verificação do ambiente de produção (05-03a, #27 e #42). Função pura: recebe as
// variáveis de ambiente e devolve os problemas encontrados quando VERCEL_ENV=production.
// Nunca devolve valores, só os nomes das variáveis, para poder ir ao log (D-005).
// Os seletores (src/auth/escolher.ts, src/google/escolher.ts, src/ai/escolher.ts) já
// recusam o simulado em produção na hora do uso; esta verificação avisa antes, na subida.
// Sem importações: o script scripts/verificar-producao.mjs a carrega direto pelo Node.

type Ambiente = Record<string, string | undefined>;

/** Variáveis sem as quais produção não funciona. */
export const OBRIGATORIAS_EM_PRODUCAO = [
  "DATABASE_URL",
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "MESA10_CHAVE_CREDENCIAL",
  "CRON_SECRET",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "ANTHROPIC_API_KEY",
] as const;

/** Seletores que não podem valer "simulado" em produção (o da autenticação expõe /dev/caixa-de-entrada). */
export const PROIBIDAS_SIMULADO_EM_PRODUCAO = [
  "MESA10_AUTH",
  "MESA10_GOOGLE",
  "MESA10_IA",
] as const;

export type ProblemaDeProducao =
  | { tipo: "faltando"; variavel: string }
  | { tipo: "simulado"; variavel: string };

/** O ambiente é o de produção da Vercel? */
export function emProducao(env: Ambiente): boolean {
  return env.VERCEL_ENV?.trim() === "production";
}

/** Problemas da configuração de produção; lista vazia fora de produção ou sem problema. */
export function verificarProducao(env: Ambiente): ProblemaDeProducao[] {
  // No preview só a autenticação simulada é proibida (#42); Google e IA simulados
  // continuam valendo ali enquanto o Google real não sai.
  if (env.VERCEL_ENV?.trim() === "preview")
    return env.MESA10_AUTH?.trim().toLowerCase() === "simulado"
      ? [{ tipo: "simulado", variavel: "MESA10_AUTH" }]
      : [];
  if (!emProducao(env)) return [];
  const problemas: ProblemaDeProducao[] = [];
  for (const variavel of OBRIGATORIAS_EM_PRODUCAO) {
    // Só espaços conta como faltando: é o que sobra de colar um valor vazio no painel.
    if (!env[variavel]?.trim()) problemas.push({ tipo: "faltando", variavel });
  }
  for (const variavel of PROIBIDAS_SIMULADO_EM_PRODUCAO) {
    if (env[variavel]?.trim().toLowerCase() === "simulado")
      problemas.push({ tipo: "simulado", variavel });
  }
  return problemas;
}

/** Texto de um problema, só com o nome da variável. */
export function descreverProblema(problema: ProblemaDeProducao): string {
  return problema.tipo === "faltando"
    ? `${problema.variavel} não está definida`
    : `${problema.variavel}=simulado não pode ser usado na Vercel`;
}

/**
 * Passa à saída de log um aviso por problema ("produção: ..." ou "preview: ...") e
 * devolve quantos achou.
 * Não lança: o processo segue no ar e os seletores recusam o resto no uso. A saída vem de
 * fora (instrumentation.ts usa o alerta de src/ai/registro.ts, uma das saídas de log).
 */
export function registrarVerificacaoDeProducao(
  env: Ambiente,
  saida: (linha: string) => void,
): number {
  const problemas = verificarProducao(env);
  const nome = env.VERCEL_ENV?.trim() === "preview" ? "preview" : "produção";
  for (const problema of problemas)
    saida(`${nome}: ${descreverProblema(problema)}`);
  return problemas.length;
}
