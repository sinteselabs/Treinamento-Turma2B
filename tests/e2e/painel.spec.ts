import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import pg from "pg";
import { idSimulado } from "../../src/auth/provedor-simulado";
import { periodoFixo } from "../../src/metrics/periodo";
import { consultar, urlDoBancoDeTeste } from "./banco";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function semViolacoes(page: Page) {
  // O Next manda o <title> das páginas dinâmicas por streaming: espera ele chegar.
  await expect(page).toHaveTitle(/\S/);
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function entrarComContaNova(page: Page): Promise<string> {
  const email = `painel-${randomUUID().slice(0, 8)}@exemplo.com`;
  await page.goto("/entrar?modo=criar");
  await page.getByLabel("Nome").fill("Pessoa do Painel");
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

/** Um estabelecimento com o usuário no papel dado (o root é outro, se convidado). */
async function estabelecimento(
  usuario: string,
  papel: "root" | "convidado",
  nome = "Bistrô do Painel",
): Promise<string> {
  const root = papel === "root" ? usuario : randomUUID();
  if (papel === "convidado")
    await consultar(
      "insert into usuarios (id, nome, email) values ($1, 'Outro', $2)",
      [root, `${root}@exemplo.com`],
    );
  const [{ id }] = await consultar<{ id: string }>(
    `insert into estabelecimentos
       (perfil_google, nome, tom_de_voz_id, ultima_atualizacao)
     select $1, $2, id, now() from tons_de_voz where padrao returning id`,
    [`perfil-painel-${randomUUID()}`, nome],
  );
  const acesso = `insert into acessos (usuario_id, estabelecimento_id, papel)
                  values ($1, $2, $3)`;
  await consultar(acesso, [root, id, "root"]);
  if (papel === "convidado")
    await consultar(acesso, [usuario, id, "convidado"]);
  return id;
}

/** Três avaliações de 5 estrelas hoje (um aumento), uma delas respondida. */
async function avaliacoesDeHoje(loja: string) {
  await consultar(
    `insert into avaliacoes
       (estabelecimento_id, id_google, estrelas, data, situacao)
     select $1, 'av-' || n, 5, now(),
            case when n = 1 then 'respondida' else 'pendente' end
       from generate_series(1, 3) n`,
    [loja],
  );
}

const cartao = (page: Page, nome: string) =>
  page.getByRole("region", { name: nome }).locator("p");

const aplicar = (page: Page) =>
  page.getByRole("button", { name: "Aplicar" }).click();

for (const papel of ["root", "convidado"] as const) {
  test(`UC-03 como ${papel}: abre, troca o recorte e recusa período inválido`, async ({
    page,
  }) => {
    const usuario = await entrarComContaNova(page);
    const loja = await estabelecimento(usuario, papel);
    await avaliacoesDeHoje(loja);
    await page.goto(`/painel?estabelecimento=${loja}`);

    await expect(page.getByLabel("Este mês")).toBeChecked();
    await expect(cartao(page, "Total de comentários")).toHaveText("3");
    await expect(cartao(page, "Respondidos")).toHaveText("1");
    await expect(
      page.getByRole("listitem").filter({ hasText: "Positivo" }),
    ).toContainText("+3 avaliações");
    await expect(page.getByText("Última atualização")).toBeVisible();
    await page.getByText("Ver os dados em tabela").click();
    await expect(page.getByRole("row", { name: "5 estrelas 3" })).toBeVisible();
    await semViolacoes(page);

    await page.getByText("Mês passado", { exact: true }).click();
    await aplicar(page);
    await expect(page).toHaveURL(/periodo=mes-passado/);
    await expect(cartao(page, "Total de comentários")).toHaveText("0");
    await expect(
      page.getByText("Não houve avaliações ou aumentos no período."),
    ).toBeVisible();
    await semViolacoes(page);

    const hoje = periodoFixo("este-mes").ate;
    const de = page.getByLabel("De", { exact: true });
    await de.fill("2025-01-01");
    await page.getByLabel("Até").fill(hoje);
    await expect(page.getByLabel("Personalizado")).toBeChecked();
    await aplicar(page);
    await expect(
      page.getByRole("alert").filter({ hasText: "90 dias" }),
    ).toBeVisible();
    await expect(de).toHaveValue("2025-01-01");
    await semViolacoes(page);

    await de.fill(hoje);
    await aplicar(page);
    await expect(page).toHaveURL(new RegExp(`de=${hoje}&ate=${hoje}`));
    await expect(cartao(page, "Total de comentários")).toHaveText("3");

    // Voltar pelo navegador devolve o período e o filtro anteriores.
    await page.goBack();
    await expect(de).toHaveValue("2025-01-01");
  });
}

test("estabelecimento sem acesso: acesso negado e o seletor", async ({
  page,
}) => {
  const usuario = await entrarComContaNova(page);
  await estabelecimento(usuario, "root", "Minha Loja");
  const [{ id: alheia }] = await consultar<{ id: string }>(
    `insert into estabelecimentos (perfil_google, nome, tom_de_voz_id)
     select $1, 'Alheia', id from tons_de_voz where padrao returning id`,
    [`perfil-painel-${randomUUID()}`],
  );
  await page.goto(`/painel?estabelecimento=${alheia}`);
  await expect(
    page.getByRole("heading", { name: "Acesso negado" }),
  ).toBeVisible();
  await expect(page.getByText("Alheia")).toHaveCount(0);
  await expect(page.getByText("Total de comentários")).toHaveCount(0);
  await semViolacoes(page);
  await page.getByRole("button", { name: "Abrir" }).click();
  await expect(
    page.getByRole("heading", { name: "Painel de métricas" }),
  ).toBeVisible();
});

test("desconectado: o root vê o aviso; 360 px sem rolagem lateral", async ({
  page,
}) => {
  const usuario = await entrarComContaNova(page);
  const loja = await estabelecimento(usuario, "root");
  await consultar(
    "update estabelecimentos set situacao = 'desconectado' where id = $1",
    [loja],
  );
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`/painel?estabelecimento=${loja}`);
  await expect(
    page.getByRole("link", { name: "Reconectar Bistrô do Painel" }),
  ).toBeVisible();
  await expect(cartao(page, "Média por mês")).toHaveText("0");
  const sobra = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(sobra).toBeLessThanOrEqual(0);
  await semViolacoes(page);
});

test("enquanto carrega: espaço reservado nos cartões e filtro em uso", async ({
  page,
}) => {
  const usuario = await entrarComContaNova(page);
  const loja = await estabelecimento(usuario, "root");
  // Segura a consulta das métricas travando a tabela por um instante.
  const trava = new pg.Client({ connectionString: urlDoBancoDeTeste() });
  await trava.connect();
  try {
    await trava.query("begin");
    await trava.query("lock table avaliacoes in access exclusive mode");
    await page.goto(`/painel?estabelecimento=${loja}`, {
      waitUntil: "commit",
    });
    await expect(page.locator("[data-esqueleto]")).toHaveCount(4);
    await page.getByText("Total", { exact: true }).click();
    await expect(page.getByLabel("Total", { exact: true })).toBeChecked();
  } finally {
    await trava.end();
  }
  await expect(cartao(page, "Total de comentários")).toHaveText("0");
});
