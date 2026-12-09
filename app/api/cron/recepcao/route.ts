// Rota da recepção periódica (02-04), chamada pelo agendador a cada 15 minutos.
// Recusa quem não traz o segredo do agendador; a resposta não tem dado pessoal.
import { banco } from "../../../../src/data/banco";
import { clienteGoogle } from "../../../../src/google/escolher";
import { chamadaDoAgendador } from "../../../../src/reviews/agendador";
import { rodadaDeRecepcao } from "../../../../src/reviews/recepcao";

// Os estabelecimentos são lidos um por vez; o limite da função é o do plano da Vercel.
export const maxDuration = 60;

export async function GET(requisicao: Request): Promise<Response> {
  if (!chamadaDoAgendador(requisicao.headers.get("authorization")))
    return Response.json({ erro: "não autorizado" }, { status: 401 });
  // Uma conexão só: a trava de cada estabelecimento vale para a sessão dela.
  const conexao = await banco().connect();
  let quebrou = false;
  try {
    return Response.json(await rodadaDeRecepcao(conexao, clienteGoogle()));
  } catch (erro) {
    quebrou = true;
    throw erro;
  } finally {
    conexao.release(quebrou);
  }
}
