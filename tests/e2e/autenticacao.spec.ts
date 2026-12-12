import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { idSimulado } from "../../src/auth/provedor-simulado";
import { consultar } from "./banco";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
/** Um e-mail novo por teste: o banco local é compartilhado entre execuções. */
function emailNovo() {
  return `e2e-${randomUUID().slice(0, 8)}@exemplo.com`;
}

async function semViolacoes(page: Page) {
  // O Next manda o <title> das páginas dinâmicas por streaming: espera ele chegar.
  await expect(page).toHaveTitle(/\S/);
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function pedirLink(
  page: Page,
  modo: "entrar" | "criar",
  email: string,
  nome = "",
) {
  await page.goto(modo === "criar" ? "/entrar?modo=criar" : "/entrar");
  if (modo === "criar") await page.getByLabel("Nome").fill(nome);
  await page.getByLabel("E-mail").fill(email);
  await page
    .getByRole("button", { name: modo === "criar" ? "Criar conta" : "Entrar" })
    .click();
  await expect(page.getByText("Confira seu e-mail")).toBeVisible();
}

async function abrirLink(page: Page, email: string) {
  await page.goto("/dev/caixa-de-entrada");
  await page
    .getByRole("link", { name: `Entrar no Mesa10 (${email})` })
    .first()
    .click();
}

test("criar conta: link pela caixa de entrada leva a registrar estabelecimento", async ({
  page,
}) => {
  const email = emailNovo();
  await page.goto("/entrar?modo=criar");
  await semViolacoes(page);
  await pedirLink(page, "criar", email, "Ana Teste");
  await expect(page.getByText(email)).toHaveCount(0); // só o e-mail mascarado
  await semViolacoes(page);

  await abrirLink(page, email);
  await expect(page).toHaveURL(/\/estabelecimentos\/novo$/);
  await expect(
    page.getByRole("heading", { name: "Registrar estabelecimento" }),
  ).toBeVisible();

  const linhas = await consultar<{ id: string; nome: string }>(
    "select id, nome from usuarios where email = $1",
    [email],
  );
  expect(linhas).toEqual([{ id: idSimulado(email), nome: "Ana Teste" }]);

  // Com sessão, "Entrar" leva direto para dentro.
  await page.goto("/entrar");
  await expect(page).toHaveURL(/\/estabelecimentos\/novo$/);
});

test("quem tem estabelecimento entra no Painel e sai", async ({ page }) => {
  const email = emailNovo();
  const id = idSimulado(email);
  await consultar(
    `with u as (insert into usuarios (id, nome, email) values ($1, 'Bia', $2) returning id),
          tom as (insert into tons_de_voz (nome, instrucao) values ($3, 'i') returning id),
          loja as (insert into estabelecimentos (perfil_google, nome, tom_de_voz_id)
                   select $3, 'Cantina E2E', id from tom returning id)
     insert into acessos (usuario_id, estabelecimento_id, papel)
     select u.id, loja.id, 'root' from u, loja`,
    [id, email, `perfil-${randomUUID()}`],
  );

  await pedirLink(page, "entrar", email);
  await abrirLink(page, email);
  await expect(page).toHaveURL(/\/painel$/);
  await expect(page.getByText("Cantina E2E", { exact: true })).toBeVisible();
  await semViolacoes(page);

  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar\?saiu=1$/);
  await expect(page.getByText("Você saiu da sua conta.")).toBeVisible();

  await page.goto("/painel");
  await expect(page).toHaveURL(/\/entrar$/);
});

test("e-mail que já tem conta não cria outra e aponta para Entrar", async ({
  page,
}) => {
  const email = emailNovo();
  await pedirLink(page, "criar", email, "Caio");
  await abrirLink(page, email);
  await page.context().clearCookies();

  await page.goto("/entrar?modo=criar");
  await page.getByLabel("Nome").fill("Caio de novo");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(
    page.getByText("Este e-mail já tem conta. Use Entrar."),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Entrar com uma conta que já existe" }),
  ).toBeVisible();
  const linhas = await consultar("select 1 from usuarios where email = $1", [
    email,
  ]);
  expect(linhas).toHaveLength(1);
});

test("erro de validação mantém o que foi digitado", async ({ page }) => {
  await page.goto("/entrar?modo=criar");
  await page.getByLabel("Nome").fill("Duda");
  await page.getByLabel("E-mail").fill("duda@exemplo");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(
    page.getByText("Digite um e-mail completo, como nome@exemplo.com."),
  ).toBeVisible();
  await expect(page.getByLabel("Nome")).toHaveValue("Duda");
  await expect(page.getByLabel("E-mail")).toHaveValue("duda@exemplo");
  await semViolacoes(page);
});

test("o botão fica desativado enquanto envia", async ({ page }) => {
  await page.goto("/entrar");
  await page.route("**/entrar*", async (rota) => {
    if (rota.request().method() === "POST")
      await new Promise((r) => setTimeout(r, 1500));
    await rota.continue();
  });
  await page.getByLabel("E-mail").fill("ninguem@exemplo.com");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("button", { name: "Enviando…" })).toBeDisabled();
  await expect(
    page.getByText("Não há conta com este e-mail. Crie uma conta."),
  ).toBeVisible();
});

test("rotas internas sem sessão levam a Entrar", async ({ page }) => {
  for (const rota of ["/painel", "/estabelecimentos/novo", "/convites"]) {
    await page.goto(rota);
    await expect(page).toHaveURL(/\/entrar$/);
  }
});

test("link já usado mostra aviso", async ({ page }) => {
  const email = emailNovo();
  await pedirLink(page, "criar", email, "Eva");
  await page.goto("/dev/caixa-de-entrada");
  const href = await page
    .getByRole("link", { name: `Entrar no Mesa10 (${email})` })
    .first()
    .getAttribute("href");
  await page.goto(href!);
  await page.context().clearCookies();
  await page.goto(href!);
  await expect(page).toHaveURL(/\/entrar\?erro=link-invalido$/);
  await expect(
    page.getByText("Este link de entrada não vale mais. Peça outro."),
  ).toBeVisible();
});
