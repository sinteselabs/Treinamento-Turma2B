// Proteção das rotas chamadas pelo agendador (02-04). O Cron da Vercel manda
// "Authorization: Bearer <CRON_SECRET>"; o pg_cron do Supabase pode mandar o mesmo.
// Sem CRON_SECRET configurado, toda chamada é recusada.
import { createHash, timingSafeEqual } from "node:crypto";

const resumo = (texto: string) => createHash("sha256").update(texto).digest();

/** O cabeçalho Authorization traz o segredo do agendador? */
export function chamadaDoAgendador(
  autorizacao: string | null,
  segredo: string | undefined = process.env.CRON_SECRET,
): boolean {
  // Sem os espaços e a quebra de linha que vêm de colar o segredo no painel.
  const limpo = segredo?.trim();
  if (!limpo || limpo.length < 16 || !autorizacao) return false;
  // Compara resumos de mesmo tamanho, em tempo constante.
  return timingSafeEqual(resumo(autorizacao), resumo(`Bearer ${limpo}`));
}
