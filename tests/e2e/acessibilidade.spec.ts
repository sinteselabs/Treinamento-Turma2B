// Revisão de acessibilidade de todas as telas (05-03, #29, T-007): WCAG 2.2 AA.
// Em cada tela, a 1280 e a 360 px: axe, navegação só por teclado (todos os controles,
// ordem visual, foco visível, sem armadilha) e a árvore de acessibilidade (o que o leitor
// de tela lê). O relatório está em docs/acessibilidade.md.
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { idSimulado } from "../../src/auth/provedor-simulado";
import { consultar } from "./banco";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const LARGURAS = [1280, 360];
/** Abaixo desta largura o menu das telas internas fecha atrás do botão "Menu". */
const PONTO_DE_QUEBRA = 768;

type Parada = {
  chave: string | null;
  nome: string;
  topo: number;
  base: number;
  esquerda: number;
  focoVisivel: boolean;
  naJanela: boolean;
};

async function semViolacoes(page: Page) {
  // O Next manda o <title> das páginas dinâmicas por streaming: espera ele chegar.
  await expect(page).toHaveTitle(/\S/);
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function semRolagemLateral(page: Page) {
  const { conteudo, janela } = await page.evaluate(() => ({
    conteudo: document.documentElement.scrollWidth,
    janela: window.innerWidth,
  }));
  expect(conteudo, "sem rolagem lateral (WCAG 1.4.10)").toBeLessThanOrEqual(
    janela,
  );
}

/**
 * Marca, na ordem do documento, tudo o que o Tab deveria alcançar: visível, ativo e sem
 * tabindex negativo. Um grupo de rádios é uma parada só (as setas trocam a opção).
 */
function marcarParadas(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const seletor =
      'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]';
    const chaves: string[] = [];
    const grupos = new Map<string, string>();
    for (const el of document.querySelectorAll<HTMLElement>(seletor)) {
      delete el.dataset.parada;
      if (el.tabIndex < 0 || el.matches(":disabled")) continue;
      if (!el.checkVisibility({ visibilityProperty: true })) continue;
      let chave = `p${chaves.length}`;
      if (el instanceof HTMLInputElement && el.type === "radio" && el.name) {
        const grupo = grupos.get(el.name);
        if (grupo) chave = grupo;
        else grupos.set(el.name, chave);
      }
      if (!chaves.includes(chave)) chaves.push(chave);
      el.dataset.parada = chave;
    }
    return chaves;
  });
}

/** O elemento com o foco, onde está na página e se o foco aparece. */
function paradaAtual(page: Page): Promise<Parada | null> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body || el === document.documentElement)
      return null;
    const r = el.getBoundingClientRect();
    // Rádio transparente (botões de período): o foco aparece no rótulo que o envolve.
    const desenho =
      getComputedStyle(el).opacity === "0" && el.closest("label")
        ? el.closest("label")!
        : el;
    const estilo = getComputedStyle(desenho);
    const contorno =
      estilo.outlineStyle !== "none" && parseFloat(estilo.outlineWidth) > 0;
    return {
      chave: el.dataset.parada ?? null,
      nome: (
        el.getAttribute("aria-label") ||
        el.textContent ||
        el.getAttribute("name") ||
        el.tagName
      )
        .trim()
        .slice(0, 60),
      topo: r.top + scrollY,
      base: r.bottom + scrollY,
      esquerda: r.left,
      focoVisivel: contorno || estilo.boxShadow !== "none",
      naJanela:
        r.bottom > 0 &&
        r.top < innerHeight &&
        r.right > 0 &&
        r.left < innerWidth,
    };
  });
}

/**
 * Percorre a tela com Tab a partir do foco atual (ou do começo): alcança cada controle uma
 * vez, na ordem do documento e na ordem visual, com o foco visível e na janela (2.4.7,
 * 2.4.11), e o Tab termina saindo da página, sem armadilha (2.1.2).
 */
async function conferirTeclado(page: Page) {
  const esperadas = await marcarParadas(page);
  const inicio = await paradaAtual(page);
  const paradas = inicio ? [inicio] : [];
  let saiu = false;
  // O campo de data nativo tem uma parada por parte (dia, mês, ano): folga para elas.
  for (let i = 0; i <= esperadas.length * 4 + 1; i++) {
    await page.keyboard.press("Tab");
    const parada = await paradaAtual(page);
    // Sair para o navegador ou voltar ao primeiro: o foco não ficou preso.
    if (!parada || (paradas.length > 1 && parada.chave === paradas[0].chave)) {
      saiu = true;
      break;
    }
    // Partes do mesmo campo de data contam como uma parada.
    if (parada.chave !== null && parada.chave === paradas.at(-1)?.chave)
      continue;
    paradas.push(parada);
  }
  const nomes = paradas.map((p) => `${p.chave ?? "?"} ${p.nome}`);
  expect(saiu, `o Tab sai da página: ${nomes.join(" | ")}`).toBe(true);
  const desde = inicio?.chave ? esperadas.indexOf(inicio.chave) : 0;
  expect(
    paradas.map((p) => p.chave),
    `todos os controles, na ordem: ${nomes.join(" | ")}`,
  ).toEqual(esperadas.slice(desde));
  expect(paradas.filter((p) => !p.focoVisivel).map((p) => p.nome)).toEqual([]);
  expect(paradas.filter((p) => !p.naJanela).map((p) => p.nome)).toEqual([]);
  // Ordem visual: o próximo está abaixo, ou na mesma linha e à direita.
  const foraDeOrdem = paradas.slice(1).filter((b, i) => {
    const a = paradas[i];
    const abaixo = b.topo >= a.base - 2;
    const mesmaLinha = b.topo < a.base && b.base > a.topo;
    return !abaixo && !(mesmaLinha && b.esquerda >= a.esquerda - 2);
  });
  expect(foraDeOrdem.map((p) => p.nome)).toEqual([]);
}

/** O que o leitor de tela encontra: um h1, as regiões e campos com nome. */
async function conferirArvore(page: Page, navegacao: boolean) {
  const arvore = await page.locator("body").ariaSnapshot();
  const contar = (padrao: RegExp) => (arvore.match(padrao) ?? []).length;
  expect(contar(/\[level=1\]/g), `um h1 por tela:\n${arvore}`).toBe(1);
  expect(contar(/^\s*- banner\b/gm), `região banner:\n${arvore}`).toBe(1);
  expect(contar(/^\s*- main\b/gm), `região main:\n${arvore}`).toBe(1);
  if (navegacao)
    expect(arvore, "região navigation").toMatch(/^\s*- navigation\b/m);
  const semNome = arvore
    .split("\n")
    .filter((linha) =>
      /^\s*- (textbox|combobox|checkbox|radio|spinbutton|searchbox)\b(?! ")/.test(
        linha,
      ),
    );
  expect(semNome, "campos sem rótulo").toEqual([]);
}
