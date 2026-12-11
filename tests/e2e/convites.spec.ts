import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { idSimulado } from "../../src/auth/provedor-simulado";
import { consultar } from "./banco";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function semViolacoes(page: Page) {
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

const novoEmail = (quem: string) =>
  `${quem}-${randomUUID().slice(0, 8)}@exemplo.com`;

/** Cria a conta pelo link da caixa de entrada simulada. */
async function criarConta(page: Page, email: string) {
  await page.goto("/entrar?modo=criar");
  await page.getByLabel("Nome").fill("Pessoa do Convite");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByText("Confira seu e-mail")).toBeVisible();
  await page.goto("/dev/caixa-de-entrada");
  await page
    .getByRole("link", { name: `Entrar no Mesa10 (${email})` })
    .first()
    .click();
  await expect(page).toHaveURL(/\/estabelecimentos\/novo$/);
}

/** O root com um estabelecimento, já na tela Convites. */
async function rootNaTelaDeConvites(page: Page) {
  const email = novoEmail("root");
  await criarConta(page, email);
  const [{ id }] = await consultar<{ id: string }>(
    `insert into estabelecimentos (perfil_google, nome, tom_de_voz_id)
     select $1, 'Bistrô do Convite', id from tons_de_voz where padrao
     returning id`,
    [`perfil-convite-${randomUUID()}`],
  );
  await consultar(
    `insert into acessos (usuario_id, estabelecimento_id, papel)
     values ($1, $2, 'root')`,
    [idSimulado(email), id],
  );
  await page.goto(`/convites?estabelecimento=${id}`);
  return { loja: id, email };
}

async function convidar(page: Page, email: string) {
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Enviar convite" }).click();
}

const linkDoConvite = (page: Page, email: string) =>
  page
    .locator('a[href*="/convites/aceitar"]')
    .filter({ hasText: email })
    .first();

test("UC-06: o root convida, o convidado aceita e vê o Painel sem o menu Tom da IA", async ({
  page,
  browser,
}) => {
  const { loja } = await rootNaTelaDeConvites(page);
  await expect(page.getByText("Ainda não há convidados")).toBeVisible();
  await semViolacoes(page);

  const email = novoEmail("convidado");
  await convidar(page, email);
  const linha = page.getByRole("listitem").filter({ hasText: email });
  await expect(linha).toContainText("pendente");
  await semViolacoes(page);

  const outro = await browser.newContext();
  const convidado = await outro.newPage();
  await criarConta(convidado, email);
  await convidado.goto("/dev/caixa-de-entrada");
  await linkDoConvite(convidado, email).click();
  await expect(convidado).toHaveURL(`/painel?estabelecimento=${loja}`);
  const menu = convidado.getByRole("navigation", { name: "Menu principal" });
  await expect(menu.getByRole("link", { name: "Painel" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Tom da IA" })).toHaveCount(0);
  await expect(menu.getByRole("link", { name: "Convites" })).toHaveCount(0);

  for (const rota of ["/convites", "/tom-da-ia"]) {
    await convidado.goto(`${rota}?estabelecimento=${loja}`);
    await expect(
      convidado.getByRole("heading", { name: "Acesso negado" }),
    ).toBeVisible();
  }
  await outro.close();

  await page.reload();
  await expect(linha).toContainText("aceito");
});

test("o próprio e-mail é recusado com o motivo", async ({ page }) => {
  const { email } = await rootNaTelaDeConvites(page);
  await convidar(page, email);
  await expect(
    page.getByRole("alert").filter({ hasText: "seu próprio e-mail" }),
  ).toBeVisible();
  await expect(page.getByText("Ainda não há convidados")).toBeVisible();
});

// FALHA ENQUANTO proxy.ts redirecionar /convites/aceitar sem sessão para /entrar. Trocar
// test.fixme por test quando a rota for liberada no proxy.
test.fixme("quem ainda não tem conta aceita direto pelo link do convite", async ({
  page,
  browser,
}) => {
  const { loja } = await rootNaTelaDeConvites(page);
  const email = novoEmail("convidado");
  await convidar(page, email);
  await expect(
    page.getByRole("listitem").filter({ hasText: email }),
  ).toContainText("pendente");

  const outro = await browser.newContext();
  const convidado = await outro.newPage();
  await convidado.goto("/dev/caixa-de-entrada");
  await linkDoConvite(convidado, email).click();
  // O provedor não recebeu o nome no convite: a tela pede antes de criar a conta.
  await convidado.getByLabel("Seu nome").fill("Pessoa Nova");
  await convidado.getByRole("button", { name: "Aceitar convite" }).click();
  await expect(convidado).toHaveURL(`/painel?estabelecimento=${loja}`);
  await outro.close();
});
