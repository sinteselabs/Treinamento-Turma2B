// Retenção de 90 dias (05-02, D-005, FR-10): uma rotina diária apaga as avaliações com
// data de mais de 90 dias, junto com as respostas, e as conexões com o Google que
// venceram sem ser usadas (tokens cifrados, D-013). O corte é o mesmo da importação
// (`limiteDeGuarda`): uma avaliação de exatamente 90 dias ainda fica.
import { limiteDeGuarda, type Banco } from "./gravacao";

export type ResumoDaRetencao = {
  avaliacoes: number;
  respostas: number;
  conexoesVencidas: number;
};

export async function aplicarRetencao(
  banco: Banco,
  agora: Date = new Date(),
): Promise<ResumoDaRetencao> {
  const limite = limiteDeGuarda(agora);
  // As respostas iriam junto pela cascata; apagadas antes, para serem contadas.
  const respostas = await banco.query(
    `delete from respostas r using avaliacoes a
      where a.id = r.avaliacao_id and a.data < $1`,
    [limite],
  );
  const avaliacoes = await banco.query(
    "delete from avaliacoes where data < $1",
    [limite],
  );
  const conexoes = await banco.query(
    "delete from conexoes_google_pendentes where expira_em < $1",
    [agora],
  );
  return {
    avaliacoes: avaliacoes.rowCount ?? 0,
    respostas: respostas.rowCount ?? 0,
    conexoesVencidas: conexoes.rowCount ?? 0,
  };
}
