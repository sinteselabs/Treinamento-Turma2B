# Base do projeto

**Fase:** 1 · Fundação · **Situação:** não iniciada · **Necessita:** nada

## O que faz

Cria o esqueleto que todas as outras tarefas usam: o projeto Next.js em TypeScript, a conexão com PostgreSQL, lint, tipos, testes nos três níveis, a verificação automática a cada mudança e a configuração de ambientes sem segredo no repositório. Ao fim, `AGENTS.md` deixa de dizer "Criado pela tarefa 01-01" e passa a listar os comandos reais.

## O que não faz

- Tabelas do sistema: ficam em 01-02.
- Telas, cores e componentes: ficam em 01-03.
- Ambiente de produção com Google real: fica em 05-03.

## Concluído quando

- [ ] `npm run dev` sobe a aplicação localmente com uma página inicial vazia.
- [ ] Existem e estão documentados em `AGENTS.md` os comandos de executar, testar (unitário, integração, ponta a ponta), lint, tipos, build e migração.
- [ ] Um PostgreSQL local sobe por um comando documentado e o teste de integração conecta nele.
- [ ] A verificação automática roda lint, tipos e testes em cada push e PR no GitHub, e bloqueia o merge quando falha.
- [ ] Segredos são lidos só de variáveis de ambiente; existe um `.env.example` sem valores reais e `.env*` está no `.gitignore`.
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

A escrever na entrega.

## Como testar

A escrever na entrega.
