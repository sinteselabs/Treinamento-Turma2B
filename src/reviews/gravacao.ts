// Gravação de avaliações (02-03 e 02-04): a mesma rotina serve à importação inicial, que
// grava "antiga", e à recepção periódica, que grava "pendente" ou "respondida". Repetir a
// gravação nunca duplica: (estabelecimento, id no Google) é único no banco.
import type { ClientBase } from "pg";
import type { Avaliacao } from "../google/cliente";

export type Banco = Pick<ClientBase, "query">;
export type SituacaoDaAvaliacao = "antiga" | "pendente" | "respondida";

/** Avaliações com mais de 90 dias não são trazidas nem guardadas (D-005, FR-10). */
export const DIAS_GUARDADOS = 90;
const UM_DIA = 24 * 60 * 60 * 1000;

/** A data mais antiga que ainda é guardada. */
export function limiteDeGuarda(agora: Date): Date {
  return new Date(agora.getTime() - DIAS_GUARDADOS * UM_DIA);
}

/** Situação de uma avaliação nova na recepção periódica (02-04). */
export function situacaoDaNova(a: Avaliacao): SituacaoDaAvaliacao {
  return a.respondidaPeloDono ? "respondida" : "pendente";
}

/**
 * A resposta que o Google mostra é do dono só se a IA não tem resposta gerada nem
 * publicada para a avaliação. Com a resposta da IA publicada, a resposta no Google é a
 * nossa (a recepção relê as avaliações dentro da margem). Com a resposta gerada, quem
 * decide é a publicação (03-03): ela compara o texto e reconhece uma publicação nossa que
 * não chegou a ser gravada, ou marca a do dono.
 */
const DO_DONO = `(excluded.respondida_pelo_dono
  and not exists (select 1 from respostas r where r.avaliacao_id = a.id
                     and r.situacao in ('gerada', 'publicada')))`;

/**
 * Grava as avaliações de um estabelecimento num único comando (um lote por página).
 * As que já existem ficam como estão, exceto a marca de resposta do dono, que só passa
 * de falso a verdadeiro sem resposta da IA (e tira da fila uma pendente). Devolve quantas
 * entraram agora.
 */
export async function gravarAvaliacoes(
  banco: Banco,
  estabelecimentoId: string,
  avaliacoes: Avaliacao[],
  situacao: (a: Avaliacao) => SituacaoDaAvaliacao,
): Promise<number> {
  if (avaliacoes.length === 0) return 0;
  const { rows } = await banco.query(
    `insert into avaliacoes as a (estabelecimento_id, id_google, estrelas, texto,
                                  nome_autor, data, situacao, respondida_pelo_dono)
     select $1, * from unnest($2::text[], $3::smallint[], $4::text[], $5::text[],
                              $6::timestamptz[], $7::text[], $8::boolean[])
     on conflict (estabelecimento_id, id_google) do update
       set respondida_pelo_dono = case when ${DO_DONO}
                                       then true else a.respondida_pelo_dono end,
           -- O dono respondeu no Google antes da IA: sai da fila (02-04).
           situacao = case when a.situacao = 'pendente' and ${DO_DONO}
                           then 'respondida' else a.situacao end
     returning (xmax = 0) as inserida`,
    [
      estabelecimentoId,
      avaliacoes.map((a) => a.id),
      avaliacoes.map((a) => a.estrelas),
      avaliacoes.map((a) => a.texto || null),
      avaliacoes.map((a) => a.nomeExibido),
      avaliacoes.map((a) => a.data),
      avaliacoes.map(situacao),
      avaliacoes.map((a) => a.respondidaPeloDono),
    ],
  );
  return rows.filter((r) => r.inserida).length;
}

/** Quantas destas avaliações (ids do Google) estão guardadas para o estabelecimento. */
export async function contarGuardadas(
  banco: Banco,
  estabelecimentoId: string,
  idsDoGoogle: string[],
): Promise<number> {
  if (idsDoGoogle.length === 0) return 0;
  const { rows } = await banco.query(
    `select count(*)::int as n from avaliacoes
      where estabelecimento_id = $1 and id_google = any($2::text[])`,
    [estabelecimentoId, idsDoGoogle],
  );
  return rows[0].n;
}
