// Rota da retenção de 90 dias (05-02), chamada pelo agendador uma vez por dia
// (`vercel.json`). Recusa quem não traz o segredo do agendador; a resposta e o log só
// têm contagens.
import { banco } from "../../../../src/data/banco";
import { registrar } from "../../../../src/google/redacao";
import { chamadaDoAgendador } from "../../../../src/reviews/agendador";
import { aplicarRetencao } from "../../../../src/reviews/retencao";

export async function GET(requisicao: Request): Promise<Response> {
  if (!chamadaDoAgendador(requisicao.headers.get("authorization")))
    return Response.json({ erro: "não autorizado" }, { status: 401 });
  const resumo = await aplicarRetencao(banco());
  registrar("retenção de 90 dias", resumo);
  return Response.json(resumo);
}
