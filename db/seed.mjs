// Dados de desenvolvimento, todos inventados. Só roda em banco local; pode repetir.
import { pathToFileURL } from "node:url";
import path from "node:path";
import pg from "pg";
import { exigirBancoLocal } from "./local.mjs";

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [DONO, CONVIDADO, TOM_CORDIAL, TOM_DIRETO, LOJA_1, LOJA_2] = [
  1, 2, 3, 4, 5, 6,
].map(id);

/** @param {import("pg").Client} client conexão aberta em um banco já migrado */
export async function semear(client) {
  const inserir = (tabela, colunas, valores) =>
    client.query(
      `insert into ${tabela} (${colunas}) values (${valores.map((_, i) => `$${i + 1}`)})
       on conflict do nothing`,
      valores,
    );
  await inserir("usuarios", "id, nome, email", [
    DONO,
    "Dona Exemplo",
    "dono@example.com",
  ]);
  await inserir("usuarios", "id, nome, email", [
    CONVIDADO,
    "Convidado Exemplo",
    "convidado@example.com",
  ]);
  // Tons do cliente (ponto 10, migração 0012): Formal é o padrão.
  const tom = "id, nome, instrucao, padrao";
  await inserir("tons_de_voz", tom, [
    TOM_CORDIAL,
    "Formal",
    'Escreva com cortesia e linguagem formal: trate o autor por "você" sem gírias, emojis ou exclamações em excesso. Agradeça, responda ao que foi dito e, se a avaliação for negativa, peça desculpas sem prometer o que o estabelecimento não pode cumprir.',
    true,
  ]);
  await inserir("tons_de_voz", tom, [
    TOM_DIRETO,
    "Descontraído",
    "Escreva de forma leve, calorosa e próxima, como numa conversa: frases curtas, linguagem do dia a dia e no máximo um emoji. Agradeça, responda ao que foi dito e, se a avaliação for negativa, mostre que se importa e peça desculpas sem tom de brincadeira.",
    false,
  ]);
  // A migração 0006 já cria o padrão; num banco antigo ele pode ter outro id.
  const { rows: padrao } = await client.query(
    "select id from tons_de_voz where padrao",
  );
  const loja = "id, perfil_google, nome, tom_de_voz_id";
  await inserir("estabelecimentos", loja, [
    LOJA_1,
    "perfil-exemplo-1",
    "Cantina Exemplo",
    padrao[0]?.id ?? TOM_CORDIAL,
  ]);
  await inserir("estabelecimentos", loja, [
    LOJA_2,
    "perfil-exemplo-2",
    "Café Exemplo",
    TOM_DIRETO,
  ]);
  const acesso = "usuario_id, estabelecimento_id, papel";
  await inserir("acessos", acesso, [DONO, LOJA_1, "root"]);
  await inserir("acessos", acesso, [DONO, LOJA_2, "root"]);
  await inserir("acessos", acesso, [CONVIDADO, LOJA_1, "convidado"]);
  const avaliacao =
    "id, estabelecimento_id, id_google, estrelas, texto, nome_autor, data, situacao";
  const exemplos = [
    [LOJA_1, 5, "Ótimo atendimento.", "antiga"],
    [LOJA_1, 2, "A espera foi longa.", "pendente"],
    [LOJA_2, 4, null, "pendente"],
  ];
  for (const [i, [onde, estrelas, texto, situacao]] of exemplos.entries()) {
    const data = new Date(Date.now() - (i + 1) * 86_400_000);
    await inserir("avaliacoes", avaliacao, [
      id(10 + i),
      onde,
      `avaliacao-exemplo-${i}`,
      estrelas,
      texto,
      "Pessoa Exemplo",
      data,
      situacao,
    ]);
  }
}

if (
  process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
) {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  try {
    if (!process.env.DATABASE_URL)
      throw new Error("Defina DATABASE_URL (veja .env.example).");
    exigirBancoLocal(process.env.DATABASE_URL);
    await client.connect();
    await client.query("begin");
    await semear(client);
    await client.query("commit");
    console.log("Dados de desenvolvimento carregados.");
  } catch (erro) {
    console.error(erro.message);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}
