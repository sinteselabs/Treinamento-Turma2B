import { expect, test } from "@playwright/test";

test("a página inicial abre em português com o título Mesa10", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Mesa10");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mesa10");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
});
