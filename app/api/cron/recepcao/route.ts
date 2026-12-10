// Rota da recepção periódica (02-04), chamada pelo agendador a cada 15 minutos. Logo
// depois da recepção, a mesma chamada gera e publica as respostas (03-02, 03-03).
// Recusa quem não traz o segredo do agendador; a resposta não tem dado pessoal.
import { configuracaoDaIA } from "../../../../src/ai/configuracao";
import { modeloDeIA } from "../../../../src/ai/escolher";
import { rodadaDeRespostas } from "../../../../src/ai/rodada";
import { banco } from "../../../../src/data/banco";
import { clienteGoogle } from "../../../../src/google/escolher";
import { chamadaDoAgendador } from "../../../../src/reviews/agendador";
import { rodadaDeRecepcao } from "../../../../src/reviews/recepcao";

// Os estabelecimentos são lidos um por vez; o limite da função é o do plano da Vercel.
export const maxDuration = 60;

export async function GET(requisicao: Request): Promise<Response> {
  if (!chamadaDoAgendador(requisicao.headers.get("authorization")))
    return Response.json({ erro: "não autorizado" }, { status: 401 });
  // A trava de cada estabelecimento fica no banco: qualquer conexão do pool serve.
  const b = banco();
  const google = clienteGoogle();
  const recepcao = await rodadaDeRecepcao(b, google);
  const respostas = await rodadaDeRespostas(
    b,
    modeloDeIA(),
    google,
    configuracaoDaIA(),
  );
  return Response.json({ ...recepcao, respostas });
}
