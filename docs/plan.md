# Plano

**Projeto:** Mesa10 · **Versão:** 0.1 · **Data:** 2026-11-20

> **Em resumo:** o primeiro incremento cria a base, registra estabelecimentos por OAuth e recebe avaliações. Cada entrega é revisada por alguém que não a escreveu. Ivin conduz arquitetura, requisitos, IA e integrações; Lanna e Eduardo supervisionam o desenvolvimento assistido por IA em frontend e backend.

## Como o trabalho acontece

- Uma tarefa começa somente quando suas dependências estiverem concluídas.
- Todo PR recebe revisão alternada; o autor não revisa o próprio PR.
- Ivin decide arquitetura e requisitos e conduz os pipelines de IA e integrações.
- Lanna e Eduardo direcionam e supervisionam as entregas assistidas por IA no frontend e backend.

## Como será construído e verificado

| O quê | Como | Preparado por |
|---|---|---|
| Execução local | Comandos definidos na tarefa de base. | 01-01 |
| Testes | Unitários, integração e ponta a ponta conforme `docs/test-plan.md`. | 01-01 |
| Revisão | PR revisado por pessoa diferente do autor. | Todos |
| Ambientes | Local, teste e produção na Vercel/Supabase. | 01-01 |
| Segredos | Variáveis de ambiente, nunca no repositório. | 01-01 |
| Liberação | PR aprovado e verificações aprovadas antes do deploy. | Ivin |

## Fases

| Fase | Entrega | Concluída quando |
|---|---|---|
| 1 · Cadastro e recepção de avaliações | Estabelecimento conectado e avaliações recebidas. | UC-01 e a recepção da UC-02 funcionam com integração simulada. |

## Tarefas

### Fase 1 · Cadastro e recepção de avaliações

1. Base do projeto: criar Next.js, PostgreSQL, testes, lint e ambientes. Necessita: nada. Spec: `specs/01-01-base-do-projeto.md`.
2. Cadastro e OAuth: registrar estabelecimento e concluir autorização do Google. Necessita: 01-01. Spec: `specs/01-02-cadastro-e-oauth.md`.
3. Recepção de avaliações: buscar e persistir avaliações novas. Necessita: 01-02. Spec: `specs/01-03-recepcao-de-avaliacoes.md`.

## Dependências de pessoas

- O pedido de acesso à Google Business Profile API e a configuração OAuth dependem de Ivin/cliente.
- Metas numéricas de sucesso e a próxima versão de pagamentos dependem do cliente.
