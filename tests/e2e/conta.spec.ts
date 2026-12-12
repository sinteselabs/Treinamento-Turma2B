// Minha conta (05-02, #25): excluir estabelecimento e excluir a conta.
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { idSimulado } from "../../src/auth/provedor-simulado";
import { consultar } from "./banco";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function semViolacoes(page: Page) {
  // O Next manda o <title> das páginas dinâmicas por streaming: espera ele chegar.
  await expect(page).toHaveTitle(/\S/);
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

/** Cria a conta pela caixa de entrada simulada e devolve o id. */
async function criarConta(page: Page) {
  const email = `conta-${randomUUID().slice(0, 8)}@exemplo.com`;
  await page.goto("/entrar?modo=criar");
  await page.getByLabel("Nome").fill("Pessoa E2E");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByText("Confira seu e-mail")).toBeVisible();
  await page.goto("/dev/caixa-de-entrada");
  await page
    .getByRole("link", { name: `Entrar no Mesa10 (${email})` })
    .first()
    .click();
  await expect(page).toHaveURL(/\/estabelecimentos\/novo$/);
  return { id: idSimulado(email), email };
}

const usuarios = (id: string) =>
  consultar("select 1 from usuarios where id = $1", [id]);

test("sem estabelecimento, exclui a conta depois de confirmar", async ({
  page,
}) => {
  const { id, email } = await criarConta(page);
  await page.goto("/conta");
  await expect(
    page.getByRole("heading", { name: "Minha conta" }),
  ).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();
  await semViolacoes(page);

  await page.getByLabel(/Entendo que meu nome, meu e-mail/).check();
  await page.getByRole("button", { name: "Excluir minha conta" }).click();
  await expect(page).toHaveURL(/\/entrar\?excluida=1$/);
  await expect(page.getByText("Sua conta foi excluída.")).toBeVisible();
  expect(await usuarios(id)).toHaveLength(0);
});

test("root: exclui o estabelecimento antes, e então a conta", async ({
  page,
}) => {
  const { id } = await criarConta(page);
  const nome = `Loja E2E ${randomUUID().slice(0, 6)}`;
  await consultar(
    `with loja as (
       insert into estabelecimentos (perfil_google, nome, tom_de_voz_id)
       select $2, $3, id from tons_de_voz where padrao returning id)
     insert into acessos (usuario_id, estabelecimento_id, papel)
     select $1, id, 'root' from loja`,
    [id, `accounts/e2e/locations/${randomUUID()}`, nome],
  );

  await page.goto("/conta");
  await expect(
    page.getByText(`Você é responsável por ${nome}.`, { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Excluir minha conta" }),
  ).toHaveCount(0);
  await semViolacoes(page);

  await page.getByLabel(`Entendo que as avaliações`).check();
  await page.getByRole("button", { name: `Excluir ${nome}` }).click();
  await expect(page).toHaveURL(/\/conta\?excluido=1$/);
  await expect(page.getByRole("status")).toContainText(
    "Estabelecimento excluído",
  );
  expect(
    await consultar("select 1 from estabelecimentos where nome = $1", [nome]),
  ).toHaveLength(0);

  await page.getByLabel(/Entendo que meu nome/).check();
  await page.getByRole("button", { name: "Excluir minha conta" }).click();
  await expect(page).toHaveURL(/\/entrar\?excluida=1$/);
  expect(await usuarios(id)).toHaveLength(0);
});
