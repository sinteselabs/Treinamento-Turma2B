#!/usr/bin/env node
// Coloca as issues do repositório no Project "Mesa10" da organização e preenche os campos.
//
//   - cria o Project "Mesa10" na org, se não existir, e o liga ao repositório;
//   - deixa o campo Status com as etapas do fluxo (ETAPAS abaixo);
//   - cria o campo de data "Data de registro" no Project;
//   - adiciona todas as issues com a label "tarefa";
//   - em cada item: Status "Todo" se ainda estiver vazio, e "Data de registro" = dia em que a issue
//     foi criada (fuso de São Paulo);
//   - em cada issue: Type "Task", se a org tiver esse type.
//
// Uso (na sua máquina, com o GitHub CLI logado):
//   gh auth refresh -s project,read:org          # uma vez: dá ao gh acesso a Projects
//   node scripts/project-mesa10.mjs              # simulação: mostra o que faria
//   node scripts/project-mesa10.mjs --apply      # grava
//
// Idempotente: rodar de novo só acrescenta o que falta. Nunca muda um Status já escolhido,
// então pode rodar depois de cada `specs-para-issues.mjs --apply` para levar as issues novas ao Project.
// Usa GraphQL (gh project / gh api graphql), por isso não roda dentro da sessão do agente.

import { execFileSync } from "node:child_process";

const ORG = process.env.MESA10_ORG ?? "sinteselabs";
const REPO = process.env.MESA10_REPO ?? "sinteselabs/treinamento-turma2b";
const PROJECT_TITLE = "Mesa10";
const DATE_FIELD = "Data de registro";
const APPLY = process.argv.includes("--apply");

// Etapas do fluxo, na ordem das colunas do quadro.
const ETAPAS = [
  { name: "Todo", color: "GRAY", description: "Ainda não começou" },
  { name: "In Progress", color: "BLUE", description: "Em desenvolvimento" },
  { name: "To test", color: "YELLOW", description: "Entregue, esperando teste de uma pessoa" },
  { name: "ReFix", color: "ORANGE", description: "Voltou da revisão ou do teste para correção" },
  { name: "Postponed", color: "PURPLE", description: "Adiada; fora da rodada atual" },
  { name: "Done", color: "GREEN", description: "Testada e aceita" },
];
const STATUS_INICIAL = "Todo";

// ---------- gh ----------

function run(args, input) {
  return execFileSync("gh", args, { input, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
}
const json = (args) => JSON.parse(run([...args, "--format", "json"]));
function graphql(query, variables = {}) {
  const res = JSON.parse(run(["api", "graphql", "--input", "-"], JSON.stringify({ query, variables })));
  if (res.errors?.length) throw new Error(res.errors.map((e) => e.message).join("; "));
  return res.data;
}
// gh project item-list devolve cada campo com o nome em minúsculas; procura sem depender disso.
const value = (item, name) => item && Object.entries(item).find(([k]) => k.toLowerCase() === name.toLowerCase())?.[1];
const say = (msg) => console.log(`${APPLY ? "" : "[simulação] "}${msg}`);
const diaSP = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(iso));

function check() {
  try { run(["auth", "status"]); } catch { throw new Error("O gh não está logado. Rode: gh auth login"); }
  try { run(["project", "list", "--owner", ORG, "--limit", "1", "--format", "json"]); }
  catch (e) { throw new Error(`Sem acesso a Projects da org ${ORG}. Rode: gh auth refresh -s project,read:org\n${e.stderr ?? ""}`); }
}

// ---------- Project ----------

function ensureProject() {
  const list = json(["project", "list", "--owner", ORG, "--limit", "100"]).projects ?? [];
  let p = list.find((x) => x.title === PROJECT_TITLE);
  if (!p) {
    say(`criar o Project "${PROJECT_TITLE}" em ${ORG}`);
    if (!APPLY) return null;
    p = json(["project", "create", "--owner", ORG, "--title", PROJECT_TITLE]);
  }
  if (APPLY) {
    try { run(["project", "link", String(p.number), "--owner", ORG, "--repo", REPO]); }
    catch { /* já ligado */ }
  }
  console.log(`Project: ${p.title} #${p.number} ${p.url ?? ""}`);
  return p;
}

function fields(p) {
  return json(["project", "field-list", String(p.number), "--owner", ORG, "--limit", "100"]).fields;
}

function ensureStatus(p) {
  const status = fields(p).find((f) => f.name === "Status");
  if (!status) throw new Error("O Project não tem o campo Status.");
  const have = (status.options ?? []).map((o) => o.name);
  const want = ETAPAS.map((e) => e.name);
  // Só reescreve quando falta alguma etapa. Reescrever as opções pode limpar o Status dos itens,
  // então isso só acontece na primeira vez; depois, ajuste as opções pela tela do Project.
  if (want.every((n) => have.includes(n))) return;
  const extra = have.filter((n) => !want.includes(n));
  say(`Status: [${have.join(", ")}] → [${[...want, ...extra].join(", ")}]`);
  if (!APPLY) return;
  const options = [
    ...ETAPAS.map((e) => ({ name: e.name, color: e.color, description: e.description })),
    ...extra.map((n) => ({ name: n, color: "GRAY", description: "" })),
  ];
  graphql(
    `mutation($fieldId: ID!, $options: [ProjectV2SingleSelectFieldOptionInput!]) {
      updateProjectV2Field(input: { fieldId: $fieldId, singleSelectOptions: $options }) { clientMutationId }
    }`,
    { fieldId: status.id, options },
  );
}

function ensureDateField(p) {
  if (fields(p).some((f) => f.name === DATE_FIELD)) return;
  say(`criar o campo de data "${DATE_FIELD}"`);
  if (APPLY) run(["project", "field-create", String(p.number), "--owner", ORG, "--name", DATE_FIELD, "--data-type", "DATE"]);
}

// ---------- issues ----------

function repoIssues() {
  const [owner, name] = REPO.split("/");
  const out = [];
  let after = null;
  do {
    const d = graphql(
      `query($owner: String!, $name: String!, $after: String) {
        repository(owner: $owner, name: $name) {
          issueTypes(first: 25) { nodes { id name } }
          issues(first: 100, after: $after, labels: ["tarefa"], orderBy: { field: CREATED_AT, direction: ASC }) {
            pageInfo { hasNextPage endCursor }
            nodes { id number title url createdAt issueType { name } }
          }
        }
      }`,
      { owner, name, ...(after ? { after } : {}) },
    );
    out.push(...d.repository.issues.nodes);
    out.types = d.repository.issueTypes?.nodes ?? [];
    after = d.repository.issues.pageInfo.hasNextPage ? d.repository.issues.pageInfo.endCursor : null;
  } while (after);
  return out;
}

function projectItems(p) {
  const items = json(["project", "item-list", String(p.number), "--owner", ORG, "--limit", "500"]).items ?? [];
  return Object.fromEntries(items.filter((i) => i.content?.url).map((i) => [i.content.url, i]));
}

// ---------- execução ----------

check();
console.log(APPLY ? "APLICANDO\n" : "SIMULAÇÃO (use --apply para gravar)\n");

const issues = repoIssues();
const task = issues.types.find((t) => t.name === "Task");
console.log(`${issues.length} issues com a label "tarefa" em ${REPO}`);
if (!task) console.log('A org não tem o type "Task": o Type das issues fica como está.');

const project = ensureProject();
if (!project) {
  for (const i of issues) say(`#${i.number} → Status ${STATUS_INICIAL}, ${DATE_FIELD} ${diaSP(i.createdAt)}${task && !i.issueType ? ", Type Task" : ""}`);
  console.log("\nO Project ainda não existe; com --apply ele é criado e os itens preenchidos.");
  process.exit(0);
}
ensureStatus(project);
ensureDateField(project);

const f = fields(project);
const statusField = f.find((x) => x.name === "Status");
const todo = statusField.options?.find((o) => o.name === STATUS_INICIAL);
const dateField = f.find((x) => x.name === DATE_FIELD);
const items = projectItems(project);

for (const i of issues) {
  const done = [];
  let item = items[i.url];
  if (!item) {
    done.push("adicionada ao Project");
    if (APPLY) item = json(["project", "item-add", String(project.number), "--owner", ORG, "--url", i.url]);
  }
  const day = diaSP(i.createdAt);
  if (!value(item, "Status") && todo) {
    done.push(`Status ${STATUS_INICIAL}`);
    if (APPLY) run(["project", "item-edit", "--project-id", project.id, "--id", item.id, "--field-id", statusField.id, "--single-select-option-id", todo.id]);
  }
  if (value(item, DATE_FIELD) !== day) {
    done.push(`${DATE_FIELD} ${day}`);
    if (APPLY && dateField) run(["project", "item-edit", "--project-id", project.id, "--id", item.id, "--field-id", dateField.id, "--date", day]);
  }
  if (task && !i.issueType) {
    done.push("Type Task");
    if (APPLY) graphql(`mutation($id: ID!, $type: ID!) { updateIssue(input: { id: $id, issueTypeId: $type }) { issue { number } } }`, { id: i.id, type: task.id });
  }
  console.log(`#${i.number} ${i.title}: ${done.length ? done.join(", ") : "nada a fazer"}`);
}

console.log(`\nPronto. Para o quadro: abra o Project, "New view" → Board, agrupado por Status.`);
