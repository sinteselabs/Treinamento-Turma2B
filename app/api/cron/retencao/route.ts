// Rota da retenção de 90 dias (05-02), chamada pelo agendador uma vez por dia
// (`vercel.json`). Recusa quem não traz o segredo do agendador; a resposta e o log só
// têm contagens. Uma exceção na retenção responde 500 e gera alerta para a equipe só com
// o tipo do erro (05-03b).
import { banco } from "../../../../src/data/banco";
import { registrar } from "../../../../src/google/redacao";
import { enviarAlerta, tipoDoErro } from "../../../../src/monitoring/alerta";
import { chamadaDoAgendador } from "../../../../src/reviews/agendador";
import { aplicarRetencao } from "../../../../src/reviews/retencao";

export async function GET(requisicao: Request): Promise<Response> {
  if (!chamadaDoAgendador(requisicao.headers.get("authorization")))
    return Response.json({ erro: "não autorizado" }, { status: 401 });
  let resumo: Awaited<ReturnType<typeof aplicarRetencao>>;
  try {
    resumo = await aplicarRetencao(banco());
  } catch (erro) {
    await enviarAlerta("retenção de 90 dias falhou", {
      erro: tipoDoErro(erro),
    });
    return Response.json({ erro: "retenção falhou" }, { status: 500 });
  }
  registrar("retenção de 90 dias", resumo);
  return Response.json(resumo);
}
