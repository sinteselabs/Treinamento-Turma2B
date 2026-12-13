import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  OBRIGATORIAS_EM_PRODUCAO,
  descreverProblema,
  registrarVerificacaoDeProducao,
  verificarProducao,
} from "../../src/config/producao";

const completo = Object.fromEntries(
  OBRIGATORIAS_EM_PRODUCAO.map((nome) => [nome, `valor-secreto-${nome}`]),
);
const producao = { ...completo, VERCEL_ENV: "production" };

describe("verificarProducao", () => {
  it("no preview, recusa só a autenticação simulada (#42)", () => {
    expect(
      verificarProducao({ VERCEL_ENV: "preview", MESA10_AUTH: "simulado" }),
    ).toEqual([{ tipo: "simulado", variavel: "MESA10_AUTH" }]);
  });

  it("não vê problema fora de produção, mesmo sem nada", () => {
    expect(verificarProducao({})).toEqual([]);
    expect(verificarProducao({ VERCEL_ENV: "preview" })).toEqual([]);
    expect(
      verificarProducao({ VERCEL_ENV: "preview", MESA10_GOOGLE: "simulado" }),
    ).toEqual([]);
    expect(
      verificarProducao({ NODE_ENV: "production", MESA10_AUTH: "simulado" }),
    ).toEqual([]);
  });

  it("aceita produção completa e com os seletores reais ou vazios", () => {
    expect(verificarProducao(producao)).toEqual([]);
    expect(
      verificarProducao({
        ...producao,
        MESA10_AUTH: "supabase",
        MESA10_GOOGLE: "real",
        MESA10_IA: "",
      }),
    ).toEqual([]);
  });

  it("lista cada variável obrigatória que falta ou está só com espaços", () => {
    const problemas = verificarProducao({
      VERCEL_ENV: "production",
      DATABASE_URL: "   ",
    });
    expect(problemas.map((p) => p.variavel)).toEqual([
      ...OBRIGATORIAS_EM_PRODUCAO,
    ]);
    expect(problemas.every((p) => p.tipo === "faltando")).toBe(true);
  });

  it("recusa o simulado em qualquer um dos três seletores", () => {
    const problemas = verificarProducao({
      ...producao,
      MESA10_AUTH: "simulado",
      MESA10_GOOGLE: " Simulado ",
      MESA10_IA: "simulado",
    });
    expect(problemas).toEqual([
      { tipo: "simulado", variavel: "MESA10_AUTH" },
      { tipo: "simulado", variavel: "MESA10_GOOGLE" },
      { tipo: "simulado", variavel: "MESA10_IA" },
    ]);
  });

  it("descreve o problema só pelo nome", () => {
    expect(
      descreverProblema({ tipo: "faltando", variavel: "CRON_SECRET" }),
    ).toBe("CRON_SECRET não está definida");
    expect(descreverProblema({ tipo: "simulado", variavel: "MESA10_IA" })).toBe(
      "MESA10_IA=simulado não pode ser usado na Vercel",
    );
  });
});

describe("registrarVerificacaoDeProducao", () => {
  it("escreve uma linha por problema, sem nenhum valor", () => {
    const linhas: string[] = [];
    const total = registrarVerificacaoDeProducao(
      { ...producao, CRON_SECRET: "", MESA10_AUTH: "simulado" },
      (l) => linhas.push(l),
    );
    expect(total).toBe(2);
    expect(linhas).toEqual([
      "produção: CRON_SECRET não está definida",
      "produção: MESA10_AUTH=simulado não pode ser usado na Vercel",
    ]);
    expect(linhas.join("\n")).not.toContain("valor-secreto");
  });

  it("no preview, a linha diz preview (#42)", () => {
    const linhas: string[] = [];
    registrarVerificacaoDeProducao(
      { VERCEL_ENV: "preview", MESA10_AUTH: "simulado" },
      (l) => linhas.push(l),
    );
    expect(linhas).toEqual([
      "preview: MESA10_AUTH=simulado não pode ser usado na Vercel",
    ]);
  });

  it("não escreve nada sem problema", () => {
    const linhas: string[] = [];
    expect(
      registrarVerificacaoDeProducao(producao, (l) => linhas.push(l)),
    ).toBe(0);
    expect(linhas).toEqual([]);
  });
});

describe("scripts/verificar-producao.mjs", () => {
  const pasta = mkdtempSync(path.join(tmpdir(), "mesa10-producao-"));
  afterAll(() => rmSync(pasta, { recursive: true, force: true }));

  const rodar = (env: Record<string, string>, ...argumentos: string[]) => {
    // Só o PATH do processo: as variáveis desta máquina não entram na conferência.
    const limpo = { PATH: process.env.PATH ?? "", NODE_ENV: "test" as const };
    const r = spawnSync(
      process.execPath,
      [
        "--experimental-strip-types",
        "--no-warnings",
        "scripts/verificar-producao.mjs",
        ...argumentos,
      ],
      { env: { ...limpo, ...env }, encoding: "utf8" },
    );
    return { codigo: r.status, saida: r.stdout + r.stderr };
  };

  it("sai com 1 e lista os nomes quando há problema", () => {
    const { codigo, saida } = rodar({
      ...producao,
      ANTHROPIC_API_KEY: "",
      MESA10_GOOGLE: "simulado",
    });
    expect(codigo).toBe(1);
    expect(saida).toContain("ANTHROPIC_API_KEY não está definida");
    expect(saida).toContain("MESA10_GOOGLE=simulado");
    expect(saida).not.toContain("valor-secreto");
  });

  it("sai com 0 quando o arquivo de --env-file está completo", () => {
    const arquivo = path.join(pasta, ".env.production.local");
    writeFileSync(
      arquivo,
      Object.entries(completo)
        .map(([k, v]) => `${k}="${v}"`)
        .join("\n"),
    );
    const { codigo, saida } = rodar({}, "--env-file", arquivo);
    expect(codigo).toBe(0);
    expect(saida).toContain("nenhum problema");
  });

  it("no --env-file, conta a sensível vazia como definida e recusa a ausente", () => {
    const arquivo = path.join(pasta, ".env.sensiveis");
    writeFileSync(
      arquivo,
      'ANTHROPIC_API_KEY=""\nGOOGLE_CLIENT_SECRET=""\nMESA10_AUTH="simulado"\n' +
        Object.entries(completo)
          .filter(([k]) => !/ANTHROPIC|GOOGLE_CLIENT_SECRET|CRON/.test(k))
          .map(([k, v]) => `${k}="${v}"`)
          .join("\n"),
    );
    const { codigo, saida } = rodar({}, "--env-file", arquivo);
    expect(codigo).toBe(1);
    expect(saida).toContain("CRON_SECRET não está definida");
    expect(saida).toContain("MESA10_AUTH=simulado");
    expect(saida).not.toContain("ANTHROPIC_API_KEY");
    expect(saida).not.toContain("GOOGLE_CLIENT_SECRET");
  });

  it("--preview recusa só a entrada simulada (#42)", () => {
    const arquivo = path.join(pasta, ".env.preview.local");
    writeFileSync(
      arquivo,
      'MESA10_AUTH="simulado"\nMESA10_GOOGLE="simulado"\n',
    );
    const recusado = rodar({}, "--preview", "--env-file", arquivo);
    expect(recusado.codigo).toBe(1);
    expect(recusado.saida).toContain("Ambiente de preview com 1 problema(s)");
    expect(recusado.saida).toContain("MESA10_AUTH=simulado");
    expect(rodar({ VERCEL_ENV: "preview" }).codigo).toBe(0);
  });

  it("recusa rodar fora de produção, com código 2", () => {
    expect(rodar({}).codigo).toBe(2);
  });
});
