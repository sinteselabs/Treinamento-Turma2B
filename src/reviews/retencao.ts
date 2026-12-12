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
  // Um só comando (#57): ou sai tudo, ou nada. As respostas iriam junto pela cascata;
  // apagadas no mesmo comando, para serem contadas.
  const { rows } = await banco.query(
    `with velhas as (select id from avaliacoes where data < $1),
          r as (delete from respostas
                 where avaliacao_id in (select id from velhas) returning 1),
          a as (delete from avaliacoes
                 where id in (select id from velhas) returning 1),
          c as (delete from conexoes_google_pendentes
                 where expira_em < $2 returning 1)
     select (select count(*) from a)::int as avaliacoes,
            (select count(*) from r)::int as respostas,
            (select count(*) from c)::int as conexoes`,
    [limite, agora],
  );
  return {
    avaliacoes: rows[0].avaliacoes,
    respostas: rows[0].respostas,
    conexoesVencidas: rows[0].conexoes,
  };
}
