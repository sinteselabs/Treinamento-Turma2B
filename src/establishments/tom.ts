// Tom da IA de um estabelecimento (03-01, UC-05). Só o root troca o tom (FR-12): a
// gravação passa por exigirAcesso, não importa de onde venha. As próximas respostas usam
// o tom novo; as já publicadas guardam o tom com que foram feitas (respostas.tom_de_voz_id).
import type { ClientBase } from "pg";
import { exigirAcesso } from "../access/exigirAcesso";

type Banco = Pick<ClientBase, "query">;

export type TomDeVoz = { id: string; nome: string; padrao: boolean };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Os tons pré-definidos, o padrão primeiro. Só a equipe cria ou muda tons. */
export async function listarTons(banco: Banco): Promise<TomDeVoz[]> {
  const { rows } = await banco.query(
    "select id, nome, padrao from tons_de_voz order by padrao desc, nome, id",
  );
  return rows;
}

/** O tom do estabelecimento. Sem escolha do root, é o padrão dado no registro. */
export async function tomDoEstabelecimento(
  banco: Banco,
  estabelecimentoId: string,
): Promise<string | null> {
  if (!UUID.test(estabelecimentoId)) return null;
  const { rows } = await banco.query(
    "select tom_de_voz_id from estabelecimentos where id = $1",
    [estabelecimentoId],
  );
  return rows[0]?.tom_de_voz_id ?? null;
}

export type ResultadoDoTom =
  { ok: true; tom: TomDeVoz } | { ok: false; motivo: "tom-desconhecido" };

/**
 * Troca o tom. Lança AcessoNegado para quem não é root do estabelecimento; um tom que não
 * está na lista é recusado e o anterior continua.
 */
export async function salvarTom(
  banco: Banco,
  usuarioId: string,
  estabelecimentoId: string,
  tomId: string,
): Promise<ResultadoDoTom> {
  await exigirAcesso(banco, usuarioId, estabelecimentoId, "root");
  if (!UUID.test(tomId)) return { ok: false, motivo: "tom-desconhecido" };
  const { rows } = await banco.query(
    "select id, nome, padrao from tons_de_voz where id = $1",
    [tomId],
  );
  if (!rows[0]) return { ok: false, motivo: "tom-desconhecido" };
  await banco.query(
    "update estabelecimentos set tom_de_voz_id = $2 where id = $1",
    [estabelecimentoId, tomId],
  );
  return { ok: true, tom: rows[0] };
}
