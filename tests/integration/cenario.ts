import { randomUUID } from "node:crypto";
import type { Client } from "pg";

/**
 * Uma loja com um root e um convidado, e um usuário sem acesso.
 * Os nomes são únicos: pode ser chamada várias vezes no mesmo schema.
 */
export async function criarCenario(client: Client) {
  const sufixo = randomUUID();
  const [dono, convidado, estranho] = [
    randomUUID(),
    randomUUID(),
    randomUUID(),
  ];
  for (const id of [dono, convidado, estranho]) {
    await client.query(
      "insert into usuarios (id, nome, email) values ($1, 'A', $2)",
      [id, `${id}@example.com`],
    );
  }
  const { rows } = await client.query(
    `with tom as (insert into tons_de_voz (nome, instrucao) values ($1, 'i') returning id)
     insert into estabelecimentos (perfil_google, nome, tom_de_voz_id)
     select $2, 'Loja', id from tom returning id, tom_de_voz_id`,
    [`tom-${sufixo}`, `perfil-${sufixo}`],
  );
  const loja: string = rows[0].id;
  const tom: string = rows[0].tom_de_voz_id;
  await client.query(
    `insert into acessos (usuario_id, estabelecimento_id, papel)
     values ($1, $3, 'root'), ($2, $3, 'convidado')`,
    [dono, convidado, loja],
  );
  return { dono, convidado, estranho, loja, tom };
}

export type Cenario = Awaited<ReturnType<typeof criarCenario>>;
