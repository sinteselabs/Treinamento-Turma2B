// Rota da recepção periódica (02-04), chamada pelo agendador a cada 15 minutos. Logo
// depois da recepção, a mesma chamada gera e publica as respostas (03-02, 03-03).
// Recusa quem não traz o segredo do agendador; a resposta não tem dado pessoal.
// Uma falha na etapa das respostas (configuração da IA inválida, modelo sem chave, erro do
// banco) não apaga o resultado da recepção: a rota responde 200 com a etapa "falhou".
import { configuracaoDaIA } from "../../../../src/ai/configuracao";
import { modeloDeIA } from "../../../../src/ai/escolher";
import { registrarIA } from "../../../../src/ai/registro";
import {
  rodadaDeRespostas,
  type ResumoDasRespostas,
} from "../../../../src/ai/rodada";
import { banco } from "../../../../src/data/banco";
import { clienteGoogle } from "../../../../src/google/escolher";
import { chamadaDoAgendador } from "../../../../src/reviews/agendador";
import { rodadaDeRecepcao } from "../../../../src/reviews/recepcao";

// Os estabelecimentos são lidos um por vez; o limite da função é o do plano da Vercel.
export const maxDuration = 60;

type EtapaDasRespostas = ResumoDasRespostas | { situacao: "falhou" };

export async function GET(requisicao: Request): Promise<Response> {
  if (!chamadaDoAgendador(requisicao.headers.get("authorization")))
    return Response.json({ erro: "não autorizado" }, { status: 401 });
  // A trava de cada estabelecimento fica no banco: qualquer conexão do pool serve.
  const b = banco();
  const google = clienteGoogle();
  const recepcao = await rodadaDeRecepcao(b, google);
  let respostas: EtapaDasRespostas;
  try {
    respostas = await rodadaDeRespostas(
      b,
      modeloDeIA(),
      google,
      configuracaoDaIA(),
    );
  } catch (erro) {
    // Só o tipo do erro: a mensagem pode trazer detalhe da configuração.
    registrarIA("rodada de respostas falhou", {
      erro: erro instanceof Error ? erro.name : "desconhecido",
    });
    respostas = { situacao: "falhou" };
  }
  return Response.json({ ...recepcao, respostas });
}
