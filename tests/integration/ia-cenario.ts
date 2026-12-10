// Apoio dos testes da IA (03-02, 03-03, 03-04): loja com tom, avaliações pendentes e
// leituras da fila e das respostas.
import { randomUUID } from "node:crypto";
import type { Client } from "pg";
import { criarCenario } from "./cenario";

/** Uma loja conectada com um tom próprio. */
export async function lojaComTom(client: Client, instrucao = "Seja caloroso.") {
  const { loja, tom } = await criarCenario(client);
  await client.query("update tons_de_voz set instrucao = $2 where id = $1", [
    tom,
    instrucao,
  ]);
  return { loja, tom };
}

/** Uma avaliação pendente da loja; devolve o id. */
export async function novaAvaliacao(
  client: Client,
  loja: string,
  data: Date,
  extra: { texto?: string | null; nome?: string; idGoogle?: string } = {},
): Promise<string> {
  const { rows } = await client.query(
    `insert into avaliacoes (estabelecimento_id, id_google, estrelas, texto, nome_autor, data)
     values ($1, $2, 4, $3, $4, $5) returning id`,
    [
      loja,
      extra.idGoogle ?? randomUUID(),
      extra.texto === undefined ? "Gostei muito do prato." : extra.texto,
      extra.nome ?? "Joana Prado",
      data,
    ],
  );
  return rows[0].id;
}

export const respostasGuardadas = async (client: Client) =>
  (await client.query("select * from respostas order by criada_em")).rows;

/** Situação da avaliação e o estado dela na fila da IA. */
export const filaDa = async (client: Client, id: string) =>
  (
    await client.query(
      `select situacao, ia_tentativas, ia_proxima_tentativa, ia_gerando_ate
         from avaliacoes where id = $1`,
      [id],
    )
  ).rows[0];
