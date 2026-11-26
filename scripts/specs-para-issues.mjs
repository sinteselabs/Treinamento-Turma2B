#!/usr/bin/env node
// Gera e sincroniza as issues do GitHub a partir de docs/specs/ e docs/plan.md.
// A spec é a fonte: a issue resume a parte da spec que entrega e aponta para ela.
//
// Uma spec vira uma issue, ou várias quando tem a seção "## Divisão em issues":
//
//   | Issue | Entrega | Concluído quando | Necessita |
//   |---|---|---|---|
//   | a | Fluxo OAuth e registro | 1, 2, 3 | nada |
//   | b | Reconexão              | 4       | a    |
//
// "Concluído quando" lista, pela posição, os itens daquela seção da spec que a issue entrega;
// todo item precisa estar em pelo menos uma issue. "Necessita" cita letras da mesma spec.
// Quem depende da spec inteira (ex.: "Necessita: 02-02") depende de todas as issues dela.
//
// Uso:
//   node scripts/specs-para-issues.mjs                  # simulação: mostra o que faria, não muda nada
//   node scripts/specs-para-issues.mjs --apply          # cria ou atualiza labels, milestones e issues
//   node scripts/specs-para-issues.mjs --only 01-01,02-02
//   node scripts/specs-para-issues.mjs --preview 02-02b # mostra o corpo de uma issue
//
// Requer o GitHub CLI autenticado (gh auth login). Usa só a API REST (gh api).
// Idempotente: cada issue leva o marcador <!-- issue: NN-NNx --> e é atualizada, nunca duplicada.
// Não fecha nem apaga nada: o estado aberto/fechado de cada issue é das pessoas.

import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const REPO = process.env.MESA10_REPO ?? "sinteselabs/treinamento-turma2b";
const BRANCH = process.env.MESA10_BRANCH ?? "main";
const ROOT = new URL("..", import.meta.url).pathname;
const SPECS_DIR = join(ROOT, "docs/specs");
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const APPLY = process.argv.includes("--apply");
const ONLY = arg("--only") ? new Set(arg("--only").split(",")) : null;
const PREVIEW = arg("--preview");

const AREA_LABELS = {
  frontend: { name: "área: frontend", color: "1d76db", description: "Tarefa conduzida no frontend" },
  backend: { name: "área: backend", color: "5319e7", description: "Tarefa conduzida no backend" },
  "IA e integrações": { name: "área: ia-integrações", color: "0e8a16", description: "IA e integrações externas (Ivin)" },
};
const OTHER_LABELS = [
  { name: "tarefa", color: "c5def5", description: "Gerada a partir de uma spec de docs/specs/" },
  { name: "aguarda decisão", color: "d93e00", description: "Não pode começar: depende de uma decisão em aberto" },
];

// ---------- leitura dos documentos ----------

function sections(md) {
  const out = {};
  let current = "_topo";
  for (const line of md.split("\n")) {
    const h = line.match(/^## (.+)$/);
    if (h) { current = h[1].trim(); out[current] = []; continue; }
    (out[current] ??= []).push(line);
  }
  for (const k of Object.keys(out)) out[k] = out[k].join("\n").trim();
  return out;
}

const tableRows = (text) =>
  (text ?? "").split("\n").filter((l) => /^\|/.test(l) && !/^\|[-| ]+\|$/.test(l)).slice(1)
    .map((l) => l.slice(1, -1).split("|").map((c) => c.trim()));

function readPlan() {
  const plan = readFileSync(join(ROOT, "docs/plan.md"), "utf8");
  const tasks = {};
  const waits = {};
  for (const line of plan.split("\n")) {
    const row = line.match(/^\| (\d{2}-\d{2}) \| (.+?) \| (.+?) \| (.+?) \| `(.+?)` \|$/);
    if (row) tasks[row[1]] = { name: row[2], area: row[4] };
  }
  const people = plan.split("## Dependências de pessoas")[1]?.split("\n## ")[0] ?? "";
  for (const [what, who, task] of tableRows(people)) {
    for (const id of task.match(/\d{2}-\d{2}/g) ?? []) (waits[id] ??= []).push(`${what} (${who})`);
  }
  return { tasks, waits };
}

function readUnits() {
  const { tasks, waits } = readPlan();
  const ids = Object.keys(tasks).sort();
  const specs = readdirSync(SPECS_DIR).filter((f) => /^\d{2}-\d{2}-.+\.md$/.test(f)).sort().map((file) => {
    const id = file.slice(0, 5);
    const md = readFileSync(join(SPECS_DIR, file), "utf8");
    if (!tasks[id]) throw new Error(`${file} não aparece nas tabelas de tarefas de docs/plan.md`);
    const needsText = md.match(/\*\*Necessita:\*\* (.+)$/m)[1].trim();
    let needs = needsText.match(/\d{2}-\d{2}/g) ?? [];
    if (/todas as tarefas anteriores/.test(needsText)) needs = ids.filter((x) => x < id);
    for (const n of needs) if (!tasks[n]) throw new Error(`${id} necessita ${n}, que não está no plano`);
    const s = sections(md);
    const done = (s["Concluído quando"] ?? "").split("\n").filter((l) => /^- \[[ x]\]/.test(l));
    return {
      id, file, title: md.match(/^# (.+)$/m)[1].trim(),
      phase: md.match(/\*\*Fase:\*\* (.+?) · \*\*Situação/)[1].trim(),
      needs, decisions: needsText.match(/D-\d{3}/g) ?? [],
      area: tasks[id].area, waits: waits[id] ?? [], s, done,
    };
  });

  const units = [];
  for (const spec of specs) {
    const split = tableRows(spec.s["Divisão em issues"]);
    if (!split.length) {
      units.push({ key: spec.id, spec, title: spec.title, items: spec.done, local: [] });
      continue;
    }
    const covered = new Set();
    for (const [letter, title, items, needs] of split) {
      const idx = items.split(",").map((n) => Number(n.trim()));
      for (const n of idx) {
        if (!spec.done[n - 1]) throw new Error(`${spec.id}${letter}: o item ${n} não existe em "Concluído quando"`);
        covered.add(n);
      }
      const local = (needs.match(/\b[a-z]\b/g) ?? []).map((l) => spec.id + l);
      units.push({ key: spec.id + letter, spec, title, items: idx.map((n) => spec.done[n - 1]), local });
    }
    const missing = spec.done.map((_, i) => i + 1).filter((n) => !covered.has(n));
    if (missing.length) throw new Error(`${spec.id}: os itens ${missing.join(", ")} de "Concluído quando" não estão em nenhuma issue`);
  }
  const bySpec = (id) => units.filter((u) => u.spec.id === id).map((u) => u.key);
  for (const u of units) u.needs = [...u.spec.needs.flatMap(bySpec), ...u.local];
  for (const u of units) for (const n of u.local) if (!units.some((x) => x.key === n)) throw new Error(`${u.key} necessita ${n}, que não existe`);

  // Fica só a dependência direta: some quem já é alcançado por outra dependência da mesma issue.
  const graph = Object.fromEntries(units.map((u) => [u.key, new Set(u.needs)]));
  const reach = (key, seen = new Set()) => {
    for (const n of graph[key]) if (!seen.has(n)) { seen.add(n); reach(n, seen); }
    return seen;
  };
  for (const u of units) {
    const indirect = new Set(u.needs.flatMap((n) => [...reach(n)]));
    u.needs = [...new Set(u.needs)].filter((n) => !indirect.has(n)).sort();
  }
  return units;
}

// ---------- corpo da issue ----------

function body(u, numbers) {
  const { spec } = u;
  const ref = (key) => (numbers[key] ? `#${numbers[key]} (${key})` : key);
  const url = `https://github.com/${REPO}/blob/${BRANCH}/docs/specs/${spec.file}`;
  const part = u.key !== spec.id ? `, parte ${u.key.slice(5)} da spec` : "";
  const lines = [
    `<!-- issue: ${u.key} -->`,
    `> Gerada a partir de [\`docs/specs/${spec.file}\`](${url})${part}. A spec é a fonte: mude a spec e rode o gerador de novo, não edite este texto.`,
    "",
    `**Spec:** ${spec.id} · ${spec.title} · **Fase:** ${spec.phase} · **Área:** ${spec.area}`,
    `**Necessita:** ${u.needs.length ? u.needs.map(ref).join(", ") : "nada"}`,
  ];
  const waits = [...spec.decisions.filter((d) => !spec.waits.some((w) => w.includes(d))), ...spec.waits];
  if (waits.length) lines.push(`**Aguarda:** ${waits.join("; ")}`);
  lines.push("", "## O que faz", "", part ? `${u.title}.\n\nA spec inteira: ${spec.s["O que faz"]}` : spec.s["O que faz"]);
  if (!part && spec.s["O que não faz"]) lines.push("", "## O que não faz", "", spec.s["O que não faz"]);
  lines.push("", "## Concluído quando", "", u.items.join("\n"));
  if (spec.s["Testes"]) lines.push("", "## Testes da spec", "", spec.s["Testes"]);
  if (spec.s["Vem de"]) lines.push("", "## Vem de", "", spec.s["Vem de"]);
  lines.push("", "---", "Ao entregar: marque os itens também na spec. Quando a última issue da spec for entregue, escreva nela \"Resultado da entrega\" e \"Como testar\". Peça revisão a alguém que não seja o autor.");
  return lines.join("\n");
}

// ---------- GitHub (REST) ----------

function gh(args, input) {
  const out = execFileSync("gh", ["api", ...args], { input, encoding: "utf8", stdio: ["pipe", "pipe", "inherit"] });
  return out.trim() ? JSON.parse(out) : null;
}
const paged = (path) => gh(["--paginate", "--slurp", path]).flat();
const send = (method, path, payload) => gh(["-X", method, path, "--input", "-"], JSON.stringify(payload));

function ensureLabels(needed) {
  const have = new Set(paged(`repos/${REPO}/labels?per_page=100`).map((l) => l.name));
  for (const l of needed) {
    if (have.has(l.name)) continue;
    console.log(`label nova: ${l.name}`);
    if (APPLY) send("POST", `repos/${REPO}/labels`, l);
  }
}

function ensureMilestones(phases) {
  const have = Object.fromEntries(paged(`repos/${REPO}/milestones?state=all&per_page=100`).map((m) => [m.title, m.number]));
  for (const p of phases) {
    const title = `Fase ${p}`;
    if (have[title]) continue;
    console.log(`milestone nova: ${title}`);
    if (APPLY) have[title] = send("POST", `repos/${REPO}/milestones`, { title }).number;
  }
  return have;
}

function existingIssues() {
  const byKey = {};
  for (const i of paged(`repos/${REPO}/issues?state=all&per_page=100`)) {
    if (i.pull_request) continue;
    const m = (i.body ?? "").match(/<!-- issue: (\d{2}-\d{2}[a-z]?) -->/);
    if (m) byKey[m[1]] = i.number;
  }
  return byKey;
}

// ---------- execução ----------

const units = readUnits().filter((u) => !ONLY || ONLY.has(u.spec.id));
const specCount = new Set(units.map((u) => u.spec.id)).size;
console.log(`${APPLY ? "APLICANDO" : "SIMULAÇÃO (use --apply para gravar)"} · ${REPO} · ${specCount} specs → ${units.length} issues\n`);

// "aguarda decisão" só quando a spec não pode começar: uma decisão D-xxx em "Necessita".
const labelsFor = (u) => ["tarefa", AREA_LABELS[u.spec.area]?.name, u.spec.decisions.length ? "aguarda decisão" : null].filter(Boolean);
ensureLabels([...OTHER_LABELS, ...Object.values(AREA_LABELS)]);
const milestones = ensureMilestones([...new Set(units.map((u) => u.spec.phase))]);
const numbers = existingIssues();

// 1ª passada: cria as que faltam (dependências em texto); 2ª: reescreve todas com #números.
for (const pass of [1, 2]) {
  for (const u of units) {
    const payload = { title: `${u.key} · ${u.title}`, body: body(u, numbers), labels: labelsFor(u), milestone: milestones[`Fase ${u.spec.phase}`] ?? null };
    if (pass === 1 && !numbers[u.key]) {
      console.log(`criar: ${payload.title}  [${payload.labels.join(", ")}]${u.needs.length ? `  ← ${u.needs.join(", ")}` : ""}`);
      if (APPLY) numbers[u.key] = send("POST", `repos/${REPO}/issues`, payload).number;
    } else if (pass === 2 && numbers[u.key]) {
      if (APPLY) send("PATCH", `repos/${REPO}/issues/${numbers[u.key]}`, payload);
      console.log(`${APPLY ? "atualizada" : "atualizar"}: #${numbers[u.key]} ${payload.title}`);
    }
  }
}

if (PREVIEW) {
  const u = units.find((x) => x.key === PREVIEW);
  console.log(u ? `\n----- prévia de ${PREVIEW} -----\n${body(u, numbers)}` : `\n${PREVIEW} não existe`);
}
