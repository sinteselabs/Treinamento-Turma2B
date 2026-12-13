// Rota da recepção periódica (02-04), chamada pelo agendador a cada 15 minutos. Logo
// depois da recepção, a mesma chamada gera e publica as respostas (03-02, 03-03).
// Recusa quem não traz o segredo do agendador; a resposta não tem dado pessoal.
// Uma falha na etapa das respostas (configuração da IA inválida, modelo sem chave, erro do
// banco) não apaga o resultado da recepção: a rota responde 200 com a etapa "falhou".
// Uma exceção na própria recepção (banco fora, por exemplo) responde 500. As duas falhas
// geram alerta para a equipe só com o tipo do erro (05-03b).
import { configuracaoDaIA } from "../../../../src/ai/configuracao";
import { modeloDeIA } from "../../../../src/ai/escolher";
import { registrarIA } from "../../../../src/ai/registro";
import {
  rodadaDeRespostas,
  type ResumoDasRespostas,
} from "../../../../src/ai/rodada";
import { banco } from "../../../../src/data/banco";
import { clienteGoogle } from "../../../../src/google/escolher";
import {
  alertasEnviados,
  enviarAlerta,
  tipoDoErro,
} from "../../../../src/monitoring/alerta";
import { chamadaDoAgendador } from "../../../../src/reviews/agendador";
import { rodadaDeRecepcao } from "../../../../src/reviews/recepcao";

// Os estabelecimentos são lidos um por vez; o limite da função é o do plano da Vercel.
export const maxDuration = 60;

type EtapaDasRespostas = ResumoDasRespostas | { situacao: "falhou" };

export async function GET(requisicao: Request): Promise<Response> {
  if (!chamadaDoAgendador(requisicao.headers.get("authorization")))
    return Response.json({ erro: "não autorizado" }, { status: 401 });
  // A trava de cada estabelecimento fica no banco: qualquer conexão do pool serve.
  let b: ReturnType<typeof banco>;
  let google: ReturnType<typeof clienteGoogle>;
  let recepcao: Awaited<ReturnType<typeof rodadaDeRecepcao>>;
  try {
    b = banco();
    google = clienteGoogle();
    recepcao = await rodadaDeRecepcao(b, google);
  } catch (erro) {
    await enviarAlerta("recepção de avaliações falhou", {
      erro: tipoDoErro(erro),
    });
    return Response.json({ erro: "recepção falhou" }, { status: 500 });
  }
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
    registrarIA("rodada de respostas falhou", { erro: tipoDoErro(erro) });
    await enviarAlerta("rodada de respostas falhou", {
      erro: tipoDoErro(erro),
    });
    respostas = { situacao: "falhou" };
  }
  // Avisos de teto da IA (03-04) que saíram durante a rodada.
  await alertasEnviados();
  return Response.json({ ...recepcao, respostas });
}
