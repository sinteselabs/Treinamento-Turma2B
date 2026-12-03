# Base do projeto

**Fase:** 1 · Fundação · **Situação:** em andamento · **Necessita:** nada

## O que faz

Cria o esqueleto que todas as outras tarefas usam: o projeto Next.js em TypeScript, a conexão com PostgreSQL, lint, tipos, testes nos três níveis, a verificação automática a cada mudança e a configuração de ambientes sem segredo no repositório. Ao fim, `AGENTS.md` deixa de dizer "Criado pela tarefa 01-01" e passa a listar os comandos reais.

## O que não faz

- Tabelas do sistema: ficam em 01-02.
- Telas, cores e componentes: ficam em 01-03.
- Ambiente de produção com Google real: fica em 05-03.

## Concluído quando

- [x] `npm run dev` sobe a aplicação localmente com uma página inicial vazia.
- [x] Existem e estão documentados em `AGENTS.md` os comandos de executar, testar (unitário, integração, ponta a ponta), lint, tipos, build e migração.
- [x] Um PostgreSQL local sobe por um comando documentado e o teste de integração conecta nele.
- [ ] A verificação automática roda lint, tipos e testes em cada push e PR no GitHub, e bloqueia o merge quando falha.
- [x] Segredos são lidos só de variáveis de ambiente; existe um `.env.example` sem valores reais e `.env*` está no `.gitignore`.
- [ ] O projeto da Vercel (pré-visualização por PR) e o projeto de teste do Supabase existem na região de São Paulo, e o plano contratado de cada um está anotado (T-003).

## Divisão em issues

Cada linha vira uma issue. A coluna "Concluído quando" diz quais itens daquela lista, pela posição, a issue entrega.

| Issue | Entrega | Concluído quando | Necessita |
|---|---|---|---|
| a | Projeto Next.js com lint, tipos, testes e comandos documentados | 1, 2, 5 | nada |
| b | PostgreSQL local, migração e teste de integração com o banco | 3 | a |
| c | Verificação automática no GitHub Actions | 4 | a |
| d | Projetos da Vercel e do Supabase em São Paulo, com o plano anotado | 6 | a |

## Testes

- **Unitário:** um teste de exemplo que prova que o executor de testes roda.
- **Integração:** conexão com o banco de teste e execução de uma migração vazia.
- **Ponta a ponta:** a página inicial abre no navegador de teste.
- **Linhas do plano de testes:** T-003.

## Como é construído

- **Abordagem:** Next.js com App Router e TypeScript estrito; Vitest para unitário e integração; Playwright para ponta a ponta; ESLint e Prettier; GitHub Actions para a verificação. Migrações em SQL versionadas no repositório, aplicadas pela ferramenta escolhida nesta tarefa (Supabase CLI ou um ORM com migrações em TypeScript); a escolha é registrada no mapa de código.
- **O que toca que outros usam:** todos os comandos do projeto, a estrutura de pastas e a pipeline de verificação. Todas as tarefas dependem dela.
- **Risco:** o plano Hobby da Vercel só permite uma tarefa agendada por dia (ver `docs/research.md`), e 02-04 precisa de uma a cada 15 minutos. Confirmar ao abrir as contas se o plano previsto em D-003 cobre isso, e avisar Ivin se não cobrir.

## Onde no código

Áreas planejadas: Aplicação web (`app/`), Dados (`db/`), Testes (`tests/`) e a configuração na raiz.

## Vem de

D-002, D-003, D-005.

## Resultado da entrega

**01-01a (issue #2), 2026-12-01.** Entregues: Next.js 16 (App Router) em TypeScript estrito, página inicial só com o título "Mesa10" (`lang="pt-BR"`), ESLint 9, Prettier, Vitest (projetos `unit` e `integration`), Playwright com Chromium, `.gitattributes` (LF), `.gitignore`, `.env.example` e os comandos em `AGENTS.md`.

Itens 1 e 5 concluídos. O item 2 segue aberto: falta o comando de migração (01-01b). Os itens 3, 4 e 6 são das issues b, c e d. O código ainda não lê nenhum segredo, e a integração ainda não tem testes.

Versões presas: ESLint no major 9 e TypeScript em ~6.0, porque os plugins de lint ainda não aceitam versões mais novas. O npm avisa que o ESLint 9 não tem mais suporte.

**01-01b (issue #3), 2026-12-01.** Entregues: `compose.yaml` (PostgreSQL 17, porta 15432 só em 127.0.0.1), `npm run db:up`, `db:down` e `db:migrate`, executor de migrações SQL em `db/migrate.mjs`, migração vazia `0001` e teste de integração `tests/integration/banco.test.ts`. `--passWithNoTests` saiu de `test:integration`. Itens 2 e 3 concluídos. **Verificado contra um banco real (Docker Desktop, Windows):** `db:up`, `db:migrate` (1ª vez aplica a `0001`; 2ª diz "Nenhuma migração pendente.") e `npm test` passaram. A porta padrão é 15432: a 54329 cai na faixa TCP reservada pelo Windows (54289-54388) e o Docker a recusa.

**01-01c (issue #4), 2026-12-02.** Entregue: `.github/workflows/verificacao.yml`, que em todo push e PR roda `npm ci`, lint, formato, tipos e `npm test` (unitário, integração com PostgreSQL 17 de serviço e ponta a ponta, que faz o build). O item 4 fica **parcial**: a verificação existe, mas bloquear o merge é configuração do repositório no GitHub, feita pela pessoa dona (passos abaixo). O workflow só foi validado localmente; a primeira execução real acontece no push.

Para bloquear o merge: no GitHub, Settings › Branches › Add branch ruleset (ou protection rule) para `main` › marcar "Require status checks to pass" e escolher o check `Verificar` (aparece depois da primeira execução) › marcar "Require a pull request before merging" › salvar.

**01-01d (issue #5), 2026-12-03, parcial.** Supabase: projeto de teste `mesa10-teste`, organização `Mesa10` em conta pessoal, plano Free (computação Nano), região South America (São Paulo), `sa-east-1`. Criado com a Data API ativa, sem acesso automático da API a tabelas novas e com RLS automático em tabelas novas. Um primeiro projeto, `mesa10`, foi criado por engano em `us-east-2` e está pausado, sem uso. Vercel: pendente; o item 6 segue aberto.

**01-01d, Vercel bloqueada, 2026-12-03.** Conta pessoal conectada, mas o repositório `sinteselabs/Treinamento-Turma2B` não aparece para importar. O app da Vercel já existe na organização e falta liberar este repositório para ele (a tela pede leitura e escrita, inclusive em código, administração e fluxos de trabalho); a liberação será pedida a Ivin. O fluxo de clonagem não foi usado: criaria uma cópia na conta pessoal e oferecia uma equipe Pro, paga. Ainda não testado: se o plano Hobby aceita este repositório privado de organização. Nenhum projeto foi criado na Vercel.

## Como testar

Com Node 22.12+ ou 24, na raiz do repositório:

1. `npm ci` e `npx playwright install chromium`.
2. `npm run lint`, `npm run format:check` e `npm run typecheck`: terminam sem erro.
3. Com o banco no ar (`npm run db:up`), `npm test`: 1 teste unitário, 2 de integração e 1 de ponta a ponta passam. Sem o banco, a integração falha com `ECONNREFUSED`.
4. `npm run build`: gera a rota `/`.
5. Com o Docker rodando: `npm run db:up`, `npm run db:migrate` (mostra `Migrações aplicadas: 0001_migracao_vazia.sql`; repetido, `Nenhuma migração pendente.`) e `npm run test:integration` (2 testes passam).
6. `npm run dev` e abrir http://localhost:3000: aparece só o título "Mesa10", também na aba do navegador.
