import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("página de demonstração do design system", () => {
  test("não tem violações de acessibilidade (axe, WCAG 2.2 AA)", async ({
    page,
  }) => {
    await page.goto("/design-system");
    // Abre a tabela do gráfico para que ela também seja verificada.
    await page.getByText("Ver os dados em tabela").click();
    const resultado = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(resultado.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test("a 360 px não rola de lado e o que se toca tem 44 por 44 px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/design-system");
    const larguras = await page.evaluate(() => ({
      conteudo: document.documentElement.scrollWidth,
      janela: window.innerWidth,
    }));
    expect(larguras.conteudo).toBeLessThanOrEqual(larguras.janela);

    // Botões, campos, seletores, links e os rótulos que fazem papel de botão.
    const alvos = page.locator(
      "main button, main input:not([type=radio]), main select, main a, main summary, main label:has(input[type=radio])",
    );
    const pequenos: string[] = [];
    for (const alvo of await alvos.all()) {
      const caixa = await alvo.boundingBox();
      if (caixa && (caixa.width < 44 || caixa.height < 44)) {
        pequenos.push(
          `${(await alvo.textContent())?.trim()} (${caixa.width}x${caixa.height})`,
        );
      }
    }
    expect(pequenos).toEqual([]);
  });

  test("botões de período funcionam pelo teclado", async ({ page }) => {
    await page.goto("/design-system");
    const sete = page.getByRole("radio", { name: "7 dias" });
    await sete.focus();
    await expect(sete).toBeChecked();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: "30 dias" })).toBeChecked();
    await expect(page.getByRole("radio", { name: "30 dias" })).toBeFocused();
  });
});
