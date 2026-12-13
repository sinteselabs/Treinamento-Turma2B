#!/usr/bin/env node
// Confere as variáveis de produção antes do deploy (05-03a, #27 e #42). Usa a mesma regra
// do servidor (src/config/producao.ts) e sai com código 1 quando há problema. Mostra só os
// nomes das variáveis, nunca os valores.
//
// Uso:
//   VERCEL_ENV=production node --experimental-strip-types scripts/verificar-producao.mjs
//   node --experimental-strip-types scripts/verificar-producao.mjs --env-file .vercel/.env.production.local
//
// Com --env-file, lê as variáveis do arquivo (o que `vercel pull --environment=production`
// grava) e considera VERCEL_ENV=production. As variáveis marcadas como "Sensitive" na
// Vercel vêm vazias nesse arquivo; por isso, ali, uma variável presente conta como
// definida (o valor real é conferido pelo servidor ao subir, em instrumentation.ts).
// O Node 24 dispensa --experimental-strip-types.
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import {
  descreverProblema,
  verificarProducao,
} from "../src/config/producao.ts";

function ambiente(argumentos) {
  const i = argumentos.indexOf("--env-file");
  if (i === -1) return process.env;
  const arquivo = argumentos[i + 1];
  if (!arquivo) {
    console.error("Informe o arquivo depois de --env-file.");
    process.exit(2);
  }
  const doArquivo = parseEnv(readFileSync(arquivo, "utf8"));
  for (const [nome, valor] of Object.entries(doArquivo))
    if (!valor.trim()) doArquivo[nome] = "(sensível)";
  return { ...process.env, ...doArquivo, VERCEL_ENV: "production" };
}

const env = ambiente(process.argv.slice(2));
if (env.VERCEL_ENV?.trim() !== "production") {
  console.error(
    "VERCEL_ENV não é production: nada a verificar. Use --env-file ou VERCEL_ENV=production.",
  );
  process.exit(2);
}

const problemas = verificarProducao(env);
if (problemas.length === 0) {
  console.log("Ambiente de produção conferido: nenhum problema.");
} else {
  console.error(`Ambiente de produção com ${problemas.length} problema(s):`);
  for (const problema of problemas)
    console.error(`- ${descreverProblema(problema)}`);
  process.exit(1);
}
