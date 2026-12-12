import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { idSimulado } from "../../src/auth/provedor-simulado";
import { consultar } from "./banco";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DIRETO = "00000000-0000-4000-8000-000000000004";

async function semViolacoes(page: Page) {
  // O Next manda o <title> das páginas dinâmicas por streaming: espera ele chegar.
  await expect(page).toHaveTitle(/\S/);
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

/** Cria a conta pelo link da caixa de entrada simulada e devolve o id do usuário. */
async function entrarComContaNova(page: Page): Promise<string> {
  const email = `tom-${randomUUID().slice(0, 8)}@exemplo.com`;
  await page.goto("/entrar?modo=criar");
  await page.getByLabel("Nome").fill("Dono do Tom");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByText("Confira seu e-mail")).toBeVisible();
  await page.goto("/dev/caixa-de-entrada");
  await page
    .getByRole("link", { name: `Entrar no Mesa10 (${email})` })
    .first()
    .click();
  await expect(page).toHaveURL(/\/estabelecimentos\/novo$/);
  return idSimulado(email);
}

/** Um estabelecimento com o tom padrão, com o usuário no papel dado. */
async function estabelecimento(
  usuario: string,
  papel: "root" | "convidado",
): Promise<string> {
  const root = papel === "root" ? usuario : randomUUID();
  if (papel === "convidado")
    await consultar(
      "insert into usuarios (id, nome, email) values ($1, 'Outro', $2)",
      [root, `${root}@exemplo.com`],
    );
  const [{ id }] = await consultar<{ id: string }>(
    `insert into estabelecimentos (perfil_google, nome, tom_de_voz_id)
     select $1, 'Bistrô do Tom', id from tons_de_voz where padrao returning id`,
    [`perfil-tom-${randomUUID()}`],
  );
  await consultar(
    `insert into acessos (usuario_id, estabelecimento_id, papel)
     values ($1, $2, 'root')`,
    [root, id],
  );
  if (papel === "convidado")
    await consultar(
      `insert into acessos (usuario_id, estabelecimento_id, papel)
       values ($1, $2, 'convidado')`,
      [usuario, id],
    );
  return id;
}

const tomGuardado = async (loja: string) =>
  (
    await consultar<{ tom: string }>(
      "select tom_de_voz_id as tom from estabelecimentos where id = $1",
      [loja],
    )
  )[0].tom;

test("UC-05: o root vê o tom atual, salva outro e a lista fica desativada enquanto salva", async ({
  page,
}) => {
  const dono = await entrarComContaNova(page);
  const loja = await estabelecimento(dono, "root");
  await page.goto(`/tom-da-ia?estabelecimento=${loja}`);
  await expect(page.getByRole("heading", { name: "Tom da IA" })).toBeVisible();
  await expect(page.getByLabel("Cordial (provisório)")).toBeChecked();
  await semViolacoes(page);

  await page.route("**/tom-da-ia*", async (rota) => {
    if (rota.request().method() === "POST")
      await new Promise((r) => setTimeout(r, 1500));
    await rota.continue();
  });
  await page.getByText("Direto (provisório)", { exact: true }).click();
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByLabel("Direto (provisório)")).toBeDisabled();
  await expect(page.getByRole("button", { name: "Salvando…" })).toBeDisabled();

  await expect(page.getByRole("status")).toContainText(
    "Tom salvo: Direto (provisório).",
  );
  expect(await tomGuardado(loja)).toBe(DIRETO);
  await page.unroute("**/tom-da-ia*");
  await page.reload();
  await expect(page.getByLabel("Direto (provisório)")).toBeChecked();
});

test("se salvar falha, a tela avisa e o tom anterior continua", async ({
  page,
}) => {
  const dono = await entrarComContaNova(page);
  const loja = await estabelecimento(dono, "root");
  const antes = await tomGuardado(loja);
  await page.goto(`/tom-da-ia?estabelecimento=${loja}`);
  await page.route("**/tom-da-ia*", (rota) =>
    rota.request().method() === "POST"
      ? rota.fulfill({ status: 500, body: "erro" })
      : rota.continue(),
  );
  await page.getByText("Direto (provisório)", { exact: true }).click();
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Não foi possível salvar agora." }),
  ).toBeVisible();
  await expect(page.getByLabel("Cordial (provisório)")).toBeChecked();
  expect(await tomGuardado(loja)).toBe(antes);
  await semViolacoes(page);
});

test("o convidado não vê o item no menu e recebe acesso negado no endereço direto", async ({
  page,
}) => {
  const convidado = await entrarComContaNova(page);
  const loja = await estabelecimento(convidado, "convidado");
  await page.goto(`/painel?estabelecimento=${loja}`);
  const menu = page.getByRole("navigation", { name: "Menu principal" });
  await expect(menu.getByRole("link", { name: "Painel" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Tom da IA" })).toHaveCount(0);

  await page.goto(`/tom-da-ia?estabelecimento=${loja}`);
  await expect(
    page.getByRole("heading", { name: "Acesso negado" }),
  ).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(0);
  await semViolacoes(page);
});
