// Rota de saúde (05-03b, Q-04) para o monitor de disponibilidade externo. Pública: não tem
// dado pessoal nem detalhe de configuração, só "ok" (200) ou "falha" (503). Nunca em cache.
import { banco } from "../../../src/data/banco";
import { bancoResponde } from "../../../src/monitoring/saude";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const ok = await bancoResponde(banco);
  return Response.json(
    { situacao: ok ? "ok" : "falha" },
    { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } },
  );
}
