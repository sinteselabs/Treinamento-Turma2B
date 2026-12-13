// Roda uma vez quando o servidor do Next sobe (register(), Next 16). Em produção na
// Vercel, registra no log, como alerta "[mesa10:alerta] produção: ...", as variáveis que
// faltam ou que pedem o simulado (05-03a), sem derrubar o processo e sem imprimir valores
// (src/config/producao.ts).
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { registrarVerificacaoDeProducao } =
      await import("./src/config/producao");
    const { alertarEquipe } = await import("./src/ai/registro");
    registrarVerificacaoDeProducao(process.env, (linha) =>
      alertarEquipe(linha),
    );
  } catch {
    // A verificação nunca impede a subida do servidor.
  }
}
