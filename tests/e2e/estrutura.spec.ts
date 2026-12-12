import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const CAMINHO = "/design-system/estrutura";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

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
  expect(conteudo).toBeLessThanOrEqual(janela);
}

test.describe("estrutura das telas no celular (360 px)", () => {
  test.use({ viewport: { width: 360, height: 760 } });

  test("menu fechado abre pelo botão, sem rolagem lateral e sem violações", async ({
    page,
  }) => {
    await page.goto(CAMINHO);
    const menu = page.getByRole("navigation", { name: "Menu principal" });
    const botao = page.getByRole("button", { name: "Menu" });

    await expect(botao).toBeVisible();
    await expect(menu).toBeHidden();
    await semRolagemLateral(page);
    await semViolacoes(page);

    await botao.click();
    await expect(botao).toHaveAttribute("aria-expanded", "true");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("link", { name: "Tom da IA" })).toBeVisible();
    await semRolagemLateral(page);
    await semViolacoes(page);
  });

  test("o que se toca no topo e no menu tem 44 por 44 px", async ({ page }) => {
    await page.goto(CAMINHO);
    await page.getByRole("button", { name: "Menu" }).click();
    const alvos = page.locator("header a, header button, header select, nav a");
    const pequenos: string[] = [];
    for (const alvo of await alvos.all()) {
      const caixa = await alvo.boundingBox();
      if (caixa && (caixa.width < 44 || caixa.height < 44)) {
        pequenos.push(
          `${(await alvo.textContent())?.trim()} ${caixa.width}x${caixa.height}`,
        );
      }
    }
    expect(pequenos).toEqual([]);
  });

  test("a ordem do Tab segue a ordem visual: logo, Menu, seletor, Abrir", async ({
    page,
  }) => {
    await page.goto(CAMINHO);
    const logo = page.getByRole("link", { name: "Mesa10, ir ao Painel" });
    const botao = page.getByRole("button", { name: "Menu" });
    const seletor = page.getByRole("combobox", { name: "Estabelecimento" });
    const abrir = page.getByRole("button", { name: "Abrir" });

    // Confere também a ordem na tela: o que vem antes no Tab está antes (acima) na página.
    const [caixaBotao, caixaSeletor] = await Promise.all([
      botao.boundingBox(),
      seletor.boundingBox(),
    ]);
    expect(caixaBotao!.y).toBeLessThan(caixaSeletor!.y);

    await logo.focus();
    await expect(logo).toBeFocused();
    for (const alvo of [botao, seletor, abrir]) {
      await page.keyboard.press("Tab");
      await expect(alvo).toBeFocused();
    }
  });

  test("o menu abre e fecha pelo teclado", async ({ page }) => {
    await page.goto(CAMINHO);
    const botao = page.getByRole("button", { name: "Menu" });
    await botao.focus();
    await page.keyboard.press("Enter");
    await expect(botao).toHaveAttribute("aria-expanded", "true");
    // Menu aberto: depois do botão vêm o seletor e o "Abrir", e só então a lista.
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(
      page
        .getByRole("navigation", { name: "Menu principal" })
        .getByRole("link", { name: "Painel", exact: true }),
    ).toBeFocused();
    await botao.focus();
    await page.keyboard.press("Space");
    await expect(botao).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("estrutura das telas em tela larga (1280 px)", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("o menu fica aberto, sem o botão, e não há violações", async ({
    page,
  }) => {
    await page.goto(CAMINHO);
    await expect(page.getByRole("button", { name: "Menu" })).toBeHidden();
    const menu = page.getByRole("navigation", { name: "Menu principal" });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("link")).toHaveCount(5);
    await expect(menu.getByRole("link", { name: "Painel" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await semViolacoes(page);
  });

  test("o convidado não vê Tom da IA nem Convites", async ({ page }) => {
    await page.goto(`${CAMINHO}?papel=convidado`);
    const menu = page.getByRole("navigation", { name: "Menu principal" });
    await expect(menu.getByRole("link")).toHaveText(["Painel", "Minha conta"]);
    await expect(menu.getByRole("link", { name: "Tom da IA" })).toHaveCount(0);
    await expect(menu.getByRole("link", { name: "Convites" })).toHaveCount(0);
  });

  test("trocar de estabelecimento: escolher e Abrir", async ({ page }) => {
    await page.goto(CAMINHO);
    await page
      .getByRole("combobox", { name: "Estabelecimento" })
      .selectOption({ label: "Quiosque da Praia" });
    // Escolher na lista não muda nada sozinho (WCAG 3.2.2).
    await expect(page).toHaveURL(new RegExp(`${CAMINHO}$`));
    await page.getByRole("button", { name: "Abrir" }).click();
    await expect(page).toHaveURL(/estabelecimento=loja-praia/);
    await expect(page.getByRole("main")).toContainText("Quiosque da Praia");
  });

  test("Pular para o conteúdo aparece no foco e leva ao conteúdo", async ({
    page,
  }) => {
    await page.goto(CAMINHO);
    await page.keyboard.press("Tab");
    const pular = page.getByRole("link", { name: "Pular para o conteúdo" });
    await expect(pular).toBeFocused();
    await expect(pular).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
  });
});
