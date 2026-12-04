# Mapa de código

> **Em resumo:** existe o esqueleto Next.js com testes (01-01a). As demais áreas serão criadas pelas tarefas do MVP; atualize este mapa junto de cada entrega.

## Como usar

Leia apenas a área indicada pela especificação da tarefa e os arquivos relacionados nela listados.

## Existente

| Área | Caminho | O que há |
|---|---|---|
| Aplicação web | `app/` | `layout.tsx` (`lang="pt-BR"`) e `page.tsx` (página inicial) |
| Testes | `tests/unit/`, `tests/integration/`, `tests/e2e/` | Vitest em `unit` e `integration` (conecta no PostgreSQL local); Playwright em `e2e` |
| Dados | `db/`, `compose.yaml` | `migrate.mjs` (executor), `migrations/` (`0001` a `0003`), `seed.mjs` (dados de desenvolvimento) e `local.mjs` (exige banco local); o compose sobe o PostgreSQL 17 local |
| Dados protegidos | `src/data/` | `cifra.ts` (com identificador de chave) e `credenciais.ts`: credencial do Google cifrada |
| Acesso | `src/access/` | `exigirAcesso.ts`: função única de autorização por papel |
| Verificação automática | `.github/workflows/` | `verificacao.yml`: lint, formato, tipos e testes (com PostgreSQL de serviço) em todo push e PR |
| Configuração | raiz | `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `vitest.config.ts`, `playwright.config.ts`, `.gitattributes`, `.gitignore`, `.env.example` |

<!-- blueprint:planned -->
## Planejado

| Área | Caminho | O que existirá | Tarefa |
|---|---|---|---|
| Aplicação web | `app/` | Demais telas e rotas Next.js | 01-03 em diante |
| Tarefas agendadas | `app/api/cron/` | Rotas chamadas pelo agendador: recepção, IA, retenção | 02-04 |
| Autenticação | `src/auth/` | Conta, sessão e exclusão de conta | 01-04 |
| Design system | `src/ui/` | Cores, tipos, espaçamento e peças reaproveitadas | 01-03 |
| Integração Google | `src/google/` | OAuth, cliente da Business Profile API e versão simulada | 02-01 |
| Estabelecimentos | `src/establishments/` | Registro, reconexão e tom | 02-02 |
| Avaliações | `src/reviews/` | Importação, busca agendada e persistência | 02-03 |
| IA | `src/ai/` | Geração, publicação e teto de custo | 03-02 |
| Métricas | `src/metrics/` | Cálculo das métricas e aumentos drásticos | 04-01 |
| Convites | `src/invites/` | Envio e aceite de convites | 05-01 |
| Scripts | `scripts/` | `specs-para-issues.mjs`: gera e sincroniza as issues do GitHub a partir das specs; `project-mesa10.mjs`: leva as issues ao Project Mesa10 com Status, Data de registro e Type | já existe |
<!-- /blueprint:planned -->

## Migrações

Escolha da 01-01b: arquivos SQL puros e versionados em `db/migrations/` (`NNNN_nome.sql`), aplicados em ordem por um executor pequeno (`db/migrate.mjs`, biblioteca `pg`). Cada arquivo roda em uma transação e fica registrado na tabela `schema_migrations`. Motivo: sem ORM nem CLI extra, e o SQL puro pode ser copiado para `supabase/migrations/` ou aplicado pelo Supabase CLI quando o projeto existir (01-01d). Para criar uma migração, use o próximo número; não edite uma já aplicada.

## Convenções

- Os comandos estão em `AGENTS.md`. TypeScript estrito; formato pelo Prettier (documentos e `scripts/` ficam de fora).
- Não editar nem versionar os gerados: `node_modules/`, `.next/`, `next-env.d.ts`, `test-results/`, `playwright-report/`.
