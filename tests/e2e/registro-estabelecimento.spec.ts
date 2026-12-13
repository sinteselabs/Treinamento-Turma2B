// UC-01 com o Google simulado (02-02): criar conta, conectar com o Google, escolher o
// perfil e chegar ao Painel do estabelecimento.
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { idSimulado } from "../../src/auth/provedor-simulado";
import { LOCAL_SIMULADO, TITULO_SIMULADO } from "../../src/google/simulado";
import { consultar } from "./banco";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// Todos usam o mesmo perfil simulado: um teste por vez.
test.describe.configure({ mode: "serial" });

async function semViolacoes(page: Page) {
  // O Next manda o <title> das páginas dinâmicas por streaming: espera ele chegar.
  await expect(page).toHaveTitle(/\S/);
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

/** Cria a conta pela caixa de entrada simulada; termina em "Registrar estabelecimento". */
async function criarConta(page: Page, nome = "Dona E2E") {
  const email = `e2e-${randomUUID().slice(0, 8)}@exemplo.com`;
  await page.goto("/entrar?modo=criar");
  await page.getByLabel("Nome").fill(nome);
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

const conectar = (page: Page) =>
  page.getByRole("button", { name: "Conectar com o Google" }).click();

test.beforeEach(async () => {
  // O banco local é compartilhado entre execuções: o perfil simulado volta a ficar livre.
  await consultar("delete from estabelecimentos where perfil_google like $1", [
    "accounts/simulada/%",
  ]);
  // O tom padrão vem da migração 0006 (03-01).
});

test("UC-01: conecta com o Google, escolhe o perfil e chega ao Painel", async ({
  page,
}) => {
  const dono = await criarConta(page);
  await semViolacoes(page);

  await conectar(page);
  await expect(page).toHaveURL(/\/dev\/google\/consentimento\?/);
  await semViolacoes(page);
  await page.getByRole("button", { name: "Permitir" }).click();

  await expect(page).toHaveURL(/\/estabelecimentos\/novo$/);
  await expect(page.getByLabel(TITULO_SIMULADO)).toBeChecked();
  await semViolacoes(page);
  expect(await page.content()).not.toMatch(/simulado-(acesso|renovacao)/);
  await page.getByRole("button", { name: "Registrar estabelecimento" }).click();

  await expect(page).toHaveURL(/\/painel\?estabelecimento=[0-9a-f-]{36}$/);
  await expect(page.getByText(TITULO_SIMULADO, { exact: true })).toBeVisible();
  const linhas = await consultar<{ usuario_id: string; papel: string }>(
    `select a.usuario_id, a.papel from acessos a
       join estabelecimentos e on e.id = a.estabelecimento_id
      where e.perfil_google = $1`,
    [LOCAL_SIMULADO],
  );
  expect(linhas).toEqual([{ usuario_id: dono, papel: "root" }]);

  // 02-03: depois da resposta, as avaliações dos últimos 90 dias entram como antigas.
  await expect
    .poll(async () =>
      consultar<{ situacao: string; n: number }>(
        `select a.situacao, count(*)::int as n from avaliacoes a
           join estabelecimentos e on e.id = a.estabelecimento_id
          where e.perfil_google = $1 and e.importacao_concluida_em is not null
          group by a.situacao`,
        [LOCAL_SIMULADO],
      ),
    )
    .toEqual([{ situacao: "antiga", n: 3 }]);

  // A conexão foi usada: a tela volta ao botão de conectar.
  await page.goto("/estabelecimentos/novo");
  await expect(
    page.getByRole("button", { name: "Conectar com o Google" }),
  ).toBeVisible();
});

test("negar no Google não registra nada e diz que o acesso falhou", async ({
  page,
}) => {
  await criarConta(page);
  await conectar(page);
  await page.getByRole("button", { name: "Negar" }).click();
  await expect(page).toHaveURL(/\/estabelecimentos\/novo\?erro=acesso-falhou$/);
  await expect(page.getByText("O acesso ao Google falhou.")).toBeVisible();
  await semViolacoes(page);
  const linhas = await consultar(
    "select 1 from estabelecimentos where perfil_google = $1",
    [LOCAL_SIMULADO],
  );
  expect(linhas).toHaveLength(0);
});

test("retorno com state trocado é recusado", async ({ page }) => {
  await criarConta(page);
  await conectar(page);
  await expect(page).toHaveURL(/\/dev\/google\/consentimento\?/);
  await page.goto("/google/retorno?code=simulado-codigo&state=trocado");
  await expect(page).toHaveURL(/\?erro=state-invalido$/);
  await expect(
    page.getByText("Não foi possível confirmar que a autorização"),
  ).toBeVisible();
});

test("perfil já registrado por outra conta: recusa e avisa", async ({
  page,
}) => {
  const outro = randomUUID();
  await consultar(
    `with u as (insert into usuarios (id, nome, email) values ($1, 'Outra', $2) returning id),
          loja as (insert into estabelecimentos (perfil_google, nome, tom_de_voz_id)
                   select $3, 'Já registrado', id from tons_de_voz where padrao returning id)
     insert into acessos (usuario_id, estabelecimento_id, papel)
     select u.id, loja.id, 'root' from u, loja`,
    [outro, `${outro}@exemplo.com`, LOCAL_SIMULADO],
  );
  await criarConta(page);
  await conectar(page);
  await page.getByRole("button", { name: "Permitir" }).click();
  await page.getByRole("button", { name: "Registrar estabelecimento" }).click();
  await expect(
    page.getByText("já foi registrado por outra conta do Mesa10"),
  ).toBeVisible();
  await semViolacoes(page);
});

test("#12: reconecta um estabelecimento desconectado pela mesma tela", async ({
  page,
}) => {
  await criarConta(page);
  await conectar(page);
  await page.getByRole("button", { name: "Permitir" }).click();
  await page.getByRole("button", { name: "Registrar estabelecimento" }).click();
  await expect(page).toHaveURL(/\/painel\?estabelecimento=/);
  const [antes] = await consultar<{ id: string; segredo: string }>(
    `update estabelecimentos e set situacao = 'desconectado'
       from credenciais_google c
      where c.estabelecimento_id = e.id and e.perfil_google = $1
     returning e.id, c.segredo_cifrado as segredo`,
    [LOCAL_SIMULADO],
  );
  const tela = `/estabelecimentos/novo?reconectar=${antes.id}`;

  // 02-04: o Painel avisa o root e leva à reconexão.
  await page.goto(`/painel?estabelecimento=${antes.id}`);
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: `O Google recusou o acesso a ${TITULO_SIMULADO}` }),
  ).toBeVisible();
  await semViolacoes(page);
  await page
    .getByRole("link", { name: `Reconectar ${TITULO_SIMULADO}` })
    .click();
  await expect(page).toHaveURL(tela);
  await expect(
    page.getByRole("heading", { name: `Reconectar ${TITULO_SIMULADO}` }),
  ).toBeVisible();
  await semViolacoes(page);
  await conectar(page);
  await page.getByRole("button", { name: "Permitir" }).click();

  await expect(page).toHaveURL(tela);
  await expect(page.getByLabel(TITULO_SIMULADO)).toBeChecked();
  await semViolacoes(page);
  expect(await page.content()).not.toMatch(/simulado-(acesso|renovacao)/);
  await page.getByRole("button", { name: "Reconectar" }).click();

  await expect(page).toHaveURL(`/painel?estabelecimento=${antes.id}`);
  const depois = await consultar<{ situacao: string; segredo: string }>(
    `select e.situacao, c.segredo_cifrado as segredo
       from estabelecimentos e
       join credenciais_google c on c.estabelecimento_id = e.id
      where e.perfil_google = $1`,
    [LOCAL_SIMULADO],
  );
  expect(depois).toHaveLength(1);
  expect(depois[0].situacao).toBe("conectado");
  // Cifrada de novo: o texto guardado mudou.
  expect(depois[0].segredo).not.toBe(antes.segredo);
});

// UC-02 (03-02, 03-03): precisa do agendador e do modelo simulado no servidor. O servidor
// herda o ambiente de quem roda o Playwright: rode com CRON_SECRET (16+ caracteres) e
// MESA10_IA=simulado, para nenhuma chamada ir à API da Anthropic.
const SEGREDO_DO_AGENDADOR = process.env.CRON_SECRET?.trim();
const IA_SIMULADA = process.env.MESA10_IA === "simulado";

test("UC-02: avaliação nova vira resposta publicada no Google e conta como respondida", async ({
  page,
  request,
}) => {
  test.skip(
    !SEGREDO_DO_AGENDADOR || !IA_SIMULADA,
    "Rode com CRON_SECRET e MESA10_IA=simulado no ambiente.",
  );
  await criarConta(page);
  await conectar(page);
  await page.getByRole("button", { name: "Permitir" }).click();
  await page.getByRole("button", { name: "Registrar estabelecimento" }).click();
  await expect(page).toHaveURL(/\/painel\?estabelecimento=/);
  const daLoja = `select a.id from avaliacoes a
                    join estabelecimentos e on e.id = a.estabelecimento_id
                   where e.perfil_google = $1 and a.id_google = 'sim-1'`;
  await expect
    .poll(async () => (await consultar(daLoja, [LOCAL_SIMULADO])).length)
    .toBe(1);
  // A recepção (02-04) grava como pendente a avaliação nova; aqui, a de Ana Souza.
  await consultar(
    `update avaliacoes set situacao = 'pendente' where id in (${daLoja})`,
    [LOCAL_SIMULADO],
  );

  const rodada = await request.get("/api/cron/recepcao", {
    headers: { authorization: `Bearer ${SEGREDO_DO_AGENDADOR}` },
  });
  expect(rodada.status()).toBe(200);
  expect(JSON.stringify(await rodada.json())).not.toMatch(/Ana|Souza/);

  const [publicada] = await consultar<{ situacao: string; texto: string }>(
    `select a.situacao, r.texto from avaliacoes a
       join respostas r on r.avaliacao_id = a.id and r.situacao = 'publicada'
      where a.id in (${daLoja})`,
    [LOCAL_SIMULADO],
  );
  expect(publicada.situacao).toBe("respondida");
  expect(publicada.texto).toMatch(/^Olá, Ana! /);
  expect(publicada.texto).not.toContain("[nome]");
});
