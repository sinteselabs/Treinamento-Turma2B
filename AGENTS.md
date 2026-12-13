<!-- blueprint:start -->
## Blueprint

Mesa10 centraliza avaliações do Google, responde com IA e mostra métricas para estabelecimentos.

| O quê | Onde |
|---|---|
| Documentos | `docs/` |
| Plano e especificações | `docs/plan.md` e `docs/specs/` |
| Estado do projeto | `.blueprint/state.md` |
| Decisões | `docs/decisions.md` |
| Plano de testes | `docs/test-plan.md` |
| Mapa de código | `docs/code-roadmap.md` |
| Diário e marcos | `.blueprint/journal/` |

| Para | Executar |
|---|---|
| Instalar (uma vez) | `npm ci` e `npx playwright install chromium` |
| Rodar em desenvolvimento | `npm run dev` (http://localhost:3000) |
| Construir e rodar o build | `npm run build` e `npm start` |
| Testar tudo | `npm test` (unitário, integração e ponta a ponta) |
| Testar só unitário | `npm run test:unit` |
| Testar só integração | `npm run test:integration` (precisa do banco local no ar) |
| Testar só ponta a ponta | `npm run test:e2e` (faz o build e usa a porta 3100; `E2E_PORT` muda) |
| Lint | `npm run lint` |
| Formatar e conferir formato | `npm run format` e `npm run format:check` |
| Tipos | `npm run typecheck` |
| Subir o PostgreSQL local | `npm run db:up` (Docker Compose, porta 15432); `npm run db:down` desliga. Se a migração `0012` falhar com "tons 0003 e 0004 ... não encontrados" (banco local anterior à `0006`), recrie o banco: `docker compose down -v`, `npm run db:up`, `npm run db:migrate` e `npm run db:seed` |
| Migração do banco | `npm run db:migrate` (aplica as `db/migrations/*.sql` pendentes; lê `DATABASE_URL`) |
| Dados de desenvolvimento | `npm run db:seed` (só em banco local; pode repetir) |
| Conferir as variáveis de produção | `node --experimental-strip-types scripts/verificar-producao.mjs --env-file <arquivo>` (o Node 24 dispensa a opção; sem `--env-file`, use `VERCEL_ENV=production`) |
| Publicar em produção | só pelo workflow "Deploy de produção" (`.github/workflows/deploy-producao.yml`), na `main`; passo a passo em `docs/deploy.md` |

Requer Node 22.12+ ou 24. Variáveis de ambiente: copie `.env.example` para `.env.local`. A migração e o teste de integração precisam do Docker rodando e de `npm run db:up`.

Sem chaves do Supabase e do Google, o app usa provedores simulados (`MESA10_AUTH=simulado` e `MESA10_GOOGLE=simulado`, nunca em produção; a entrada simulada também nunca em preview): o link de entrada aparece em `/dev/caixa-de-entrada` e a tela de consentimento do Google em `/dev/google/consentimento`. O registro de estabelecimento precisa de um tom padrão em `tons_de_voz`; a migração `0006` cria os tons e a `0012` os troca pelos do cliente, Formal (padrão) e Descontraído (03-01). A rota do agendador (`/api/cron/recepcao`) precisa de `CRON_SECRET`.

A verificação automática (`.github/workflows/verificacao.yml`) roda em todo push e pull request: `npm ci`, lint, formato, tipos e `npm test`, com um PostgreSQL de serviço. O build é feito pelo `npm run test:e2e`. Um PR só deve ser integrado com ela verde. Quando ela termina verde num push da `main`, o workflow "Deploy de produção" (`.github/workflows/deploy-producao.yml`) confere as variáveis com `scripts/verificar-producao.mjs`, aplica as migrações no banco de produção e publica na Vercel; não há outro caminho para produção (`docs/deploy.md`). Para operar o sistema, veja `docs/guia-de-operacao.md`.

### Decisões que não devem ser contrariadas

- D-001 · Google por OAuth no projeto do Mesa10.
- D-002 · TypeScript, Next.js, PostgreSQL e tarefas agendadas.
- D-003 · Vercel e Supabase em São Paulo.
- D-004 · Claude Haiku 5.5 para respostas.
- D-005 · Minimização e proteção de dados desde a concepção.
- D-007 · Supabase Auth com link de entrada por e-mail, sem senha.
- D-008 · Estabelecimento nunca fica sem root.
- D-009 · Id do usuário vem do Supabase Auth.
- D-010 · Identificador de chave na credencial cifrada.
- D-011 · Convites sem repetição.

### Como trabalhar

1. Leia `.blueprint/state.md`, o plano e a especificação antes de começar uma tarefa.
2. Faça uma tarefa por vez, na ordem do plano, e declare seu número antes de iniciar.
3. Todo PR deve ser revisado por alguém diferente do autor.
4. Uma decisão cara de desfazer depende de escolha da pessoa usuária.
5. Não grave chaves, tokens ou senhas no repositório.
6. Entregas incluem testes, resultado e instruções de validação na especificação.
7. Registre cada sessão em `.blueprint/journal/sessions/`.
8. No máximo 200 linhas por commit e no mínimo 3 issues por PR. O `package-lock.json` vai em commit próprio, só com a dependência nova.
<!-- blueprint:end -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
