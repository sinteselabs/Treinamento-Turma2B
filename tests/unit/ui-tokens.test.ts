import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const TOKENS = "src/ui/tokens.css";

/** Todas as variáveis --cor-*, com o valor como está escrito (qualquer formato). */
function declaracoesDeCor(): [string, string][] {
  const css = readFileSync(TOKENS, "utf8");
  return [...css.matchAll(/--(cor-[\w-]+)\s*:\s*([^;]+);/gi)].map((m) => [
    m[1],
    m[2].trim(),
  ]);
}

const HEX6 = /^#[0-9a-f]{6}$/i;

function cores(): Record<string, string> {
  return Object.fromEntries(declaracoesDeCor());
}

function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string): number {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
}

/** Todos os arquivos com extensão dada abaixo das pastas. */
function arquivos(pastas: string[], extensoes: string[]): string[] {
  return pastas.flatMap((pasta) =>
    readdirSync(pasta).flatMap((nome) => {
      const caminho = join(pasta, nome);
      if (statSync(caminho).isDirectory())
        return arquivos([caminho], extensoes);
      return extensoes.some((e) => nome.endsWith(e)) ? [caminho] : [];
    }),
  );
}

describe("variáveis do design system", () => {
  // Pares usados pelas peças: [texto, fundo].
  const pares: [string, string][] = [
    ["cor-texto", "cor-fundo"],
    ["cor-texto", "cor-superficie"],
    ["cor-texto-suave", "cor-fundo"],
    ["cor-texto-suave", "cor-superficie"],
    ["cor-texto-sobre-primaria", "cor-primaria"],
    ["cor-texto-sobre-primaria", "cor-primaria-escura"],
    ["cor-primaria", "cor-fundo"],
    ["cor-primaria", "cor-superficie"],
    ["cor-erro", "cor-fundo"],
    ["cor-erro", "cor-erro-fundo"],
    ["cor-positivo", "cor-positivo-fundo"],
    ["cor-negativo", "cor-negativo-fundo"],
    // Texto comum sobre os fundos de aviso (Entrar, mensagens).
    ["cor-texto", "cor-positivo-fundo"],
    ["cor-texto", "cor-erro-fundo"],
  ];

  // Bordas, foco e marcas que não são texto: [cor, fundo].
  const paresNaoTexto: [string, string][] = [
    ["cor-borda", "cor-fundo"],
    ["cor-borda", "cor-superficie"],
    ["cor-foco", "cor-fundo"],
    // Foco sobre o item de menu em destaque, que tem fundo de superfície.
    ["cor-foco", "cor-superficie"],
  ];

  it("toda cor dos tokens está no formato #rrggbb", () => {
    const fora = declaracoesDeCor().filter(([, valor]) => !HEX6.test(valor));
    expect(fora.map(([nome, valor]) => `--${nome}: ${valor}`)).toEqual([]);
    expect(declaracoesDeCor().length).toBeGreaterThan(0);
  });

  it("toda cor dos tokens tem o contraste conferido em algum par", () => {
    const usadas = new Set([...pares, ...paresNaoTexto].flat());
    const semPar = declaracoesDeCor()
      .map(([nome]) => nome)
      .filter((nome) => !usadas.has(nome));
    expect(semPar).toEqual([]);
  });

  // O item de menu (Estrutura.module.css) usa cor-texto sobre cor-superficie ao passar o
  // mouse, e cor-primaria sobre cor-superficie quando é a tela atual: ambos estão acima.
  it.each(pares)("%s sobre %s tem contraste de pelo menos 4,5:1", (t, f) => {
    const c = cores();
    expect(c[t], t).toMatch(HEX6);
    expect(c[f], f).toMatch(HEX6);
    expect(contraste(c[t], c[f])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(paresNaoTexto)(
    "%s sobre %s tem contraste de pelo menos 3:1 (não texto)",
    (t, f) => {
      const c = cores();
      expect(c[t], t).toMatch(HEX6);
      expect(c[f], f).toMatch(HEX6);
      expect(contraste(c[t], c[f])).toBeGreaterThanOrEqual(3);
    },
  );

  it("o alvo de toque é de pelo menos 44 px", () => {
    const css = readFileSync(TOKENS, "utf8");
    const alvo = Number(/--alvo-toque:\s*(\d+)px/.exec(css)?.[1]);
    expect(alvo).toBeGreaterThanOrEqual(44);
  });

  it("nenhum CSS fora de tokens.css escreve cor ou tamanho à mão", () => {
    const proibidos = [
      /#[0-9a-f]{3,8}\b/i,
      /\b(rgb|rgba|hsl|hsla)\(/i,
      /\d(px|rem|em|pt|vh|vw)\b/i,
    ];
    // @media não lê variável: só pode usar o valor de --ponto-de-quebra-largo.
    const quebra = /--ponto-de-quebra-largo:\s*([\d.]+rem)/.exec(
      readFileSync(TOKENS, "utf8"),
    )?.[1];
    expect(quebra).toBeDefined();
    const mediaPermitida = (linha: string) =>
      linha.trim() === `@media (min-width: ${quebra}) {`;
    const css = arquivos(["src", "app"], [".css"]).filter(
      (f) => !f.replaceAll("\\", "/").endsWith(TOKENS),
    );
    expect(css.length).toBeGreaterThan(0);
    const achados = css.flatMap((f) =>
      readFileSync(f, "utf8")
        .split("\n")
        .map((linha, i) => ({ f, i: i + 1, linha }))
        .filter(({ linha }) => !mediaPermitida(linha))
        .filter(({ linha }) => proibidos.some((p) => p.test(linha))),
    );
    expect(
      achados.map(({ f, i, linha }) => `${f}:${i} ${linha.trim()}`),
    ).toEqual([]);
  });

  it("o ícone da aba usa as cores dos tokens e é XML válido", () => {
    const icone = readFileSync("app/icon.svg", "utf8");
    const c = cores();
    expect(icone).toContain(`fill="${c["cor-primaria"]}"`);
    expect(icone).toContain(c["cor-texto-sobre-primaria"]);
    // "--" dentro de um comentário XML quebra o arquivo inteiro.
    for (const [, comentario] of icone.matchAll(/<!--([\s\S]*?)-->/g)) {
      expect(comentario).not.toContain("--");
    }
  });

  it("nenhuma tela nem peça usa estilo em linha", () => {
    const tsx = arquivos(["src", "app"], [".tsx"]);
    const achados = tsx.filter((f) =>
      /\bstyle=\{/.test(readFileSync(f, "utf8")),
    );
    expect(achados).toEqual([]);
  });
});
