# Plano

**Projeto:** Mesa10 · **Versão:** 0.2 · **Data:** 2026-11-26

> **Em resumo:** o MVP tem 5 fases e 18 tarefas. Primeiro vem a fundação (base, banco, contas, design system), depois a conexão com o Google e a recepção de avaliações, a resposta automática com IA, o painel de métricas e, por fim, convites, privacidade e lançamento. Tudo é desenvolvido contra um Google simulado até a aprovação da API. Cada entrega é revisada por alguém que não a escreveu.

## Como o trabalho acontece

- Uma tarefa começa somente quando as tarefas de que ela necessita estão concluídas. Tarefas sem dependência entre si podem andar em paralelo, uma por pessoa.
- Uma tarefa cabe em uma entrega que alguém revisa de uma vez: cerca de 400 linhas alteradas ou 10 arquivos. A que não couber é dividida antes de começar.
- Todo PR recebe revisão alternada; o autor não revisa o próprio PR.
- Ivin decide arquitetura e requisitos e conduz os pipelines de IA e integrações.
- Lanna e Eduardo direcionam e supervisionam as entregas assistidas por IA no frontend e backend.
- Cada spec gera uma ou mais issues no GitHub, por `scripts/specs-para-issues.mjs`. Uma spec grande ganha a seção "Divisão em issues", que reparte seu "Concluído quando" entre issues menores. A spec é a fonte; a issue aponta para ela.
- As issues ficam no Project "Mesa10" da organização (`scripts/project-mesa10.mjs`). A etapa de cada uma é o Status: Todo → In Progress → To test → Done, com ReFix quando volta da revisão ou do teste e Postponed quando é adiada. Só uma pessoa que testou move para Done. A "Data de registro" é o dia em que a issue foi criada.

### Toda tarefa está concluída quando

- O "Concluído quando" da spec está marcado, e "Resultado da entrega" e "Como testar" estão escritos.
- Os testes rodam e passam pelo comando definido em 01-01.
- Lint, tipos e testes passam na verificação automática do PR.
- O PR foi aprovado por alguém que não é o autor.
- O mapa de código nomeia toda pasta que a tarefa criou, moveu ou apagou.

## Como será construído e verificado

| O quê | Como | Preparado por |
|---|---|---|
| Execução local | Comandos definidos na tarefa de base e listados em `AGENTS.md`. | 01-01 |
| Testes | Unitários para as regras, integração para banco, Google simulado e modelo simulado, ponta a ponta para as jornadas UC-01, UC-02, UC-03, UC-05 e UC-06, conforme `docs/test-plan.md`. | 01-01 |
| Verificado a cada mudança | Lint, tipos e testes no GitHub Actions, em cada push e PR. | 01-01 |
| Ambientes | Local; teste na Vercel (pré-visualização por PR) com Supabase de teste; produção na Vercel/Supabase em São Paulo. | 01-01, 05-03 |
| Segredos | Variáveis de ambiente de cada ambiente, nunca no repositório. | 01-01 |
| Liberação | PR aprovado e verificações aprovadas antes do deploy; volta à versão anterior pela Vercel. | Ivin, 05-03 |

## Fases

| Fase | Entrega | Concluída quando |
|---|---|---|
| 1 · Fundação | Projeto rodando, banco com acesso por papel, contas e design system. | Uma pessoa cria a conta e vê a estrutura das telas. |
| 2 · Conexão com o Google e avaliações | Estabelecimento conectado e avaliações recebidas. | UC-01 e a recepção da UC-02 funcionam com o Google simulado. |
| 3 · Resposta automática com IA | Avaliações novas respondidas no tom escolhido. | UC-02 e UC-05 funcionam de ponta a ponta com Google e modelo simulados. |
| 4 · Painel de métricas | Painel com recortes e aumentos drásticos. | UC-03 funciona para *root* e convidado. |
| 5 · Convites, privacidade e lançamento | Convites, retenção de 90 dias e produção. | UC-06 funciona, a retenção roda e o MVP está em produção. |

## Tarefas

A coluna "Área" indica o papel que conduz: IA e integrações (Ivin), frontend ou backend (Lanna e Eduardo).

### Fase 1 · Fundação

| Nº | Tarefa | Necessita | Área | Spec |
|---|---|---|---|---|
| 01-01 | Base do projeto | nada | backend | `specs/01-01-base-do-projeto.md` |
| 01-02 | Esquema do banco e acesso por papel | 01-01 | backend | `specs/01-02-esquema-e-acesso-por-papel.md` |
| 01-03 | Design system e estrutura das telas | 01-01 | frontend | `specs/01-03-design-system-e-estrutura-das-telas.md` |
| 01-04 | Autenticação de usuários | 01-02, 01-03 | backend | `specs/01-04-autenticacao-de-usuarios.md` |

### Fase 2 · Conexão com o Google e avaliações

| Nº | Tarefa | Necessita | Área | Spec |
|---|---|---|---|---|
| 02-01 | Cliente Google e Google simulado | 01-01 | IA e integrações | `specs/02-01-cliente-google-e-google-simulado.md` |
| 02-02 | Cadastro do estabelecimento com OAuth | 01-03, 01-04, 02-01 | IA e integrações | `specs/02-02-cadastro-do-estabelecimento-com-oauth.md` |
| 02-03 | Importação inicial de avaliações | 02-02 | backend | `specs/02-03-importacao-inicial-de-avaliacoes.md` |
| 02-04 | Recepção periódica de avaliações | 02-03 | backend | `specs/02-04-recepcao-periodica-de-avaliacoes.md` |

### Fase 3 · Resposta automática com IA

| Nº | Tarefa | Necessita | Área | Spec |
|---|---|---|---|---|
| 03-01 | Tons de voz e tela Tom da IA | 01-03, 01-04, 02-02 | frontend | `specs/03-01-tons-de-voz-e-tela-tom-da-ia.md` |
| 03-02 | Geração de respostas com IA | 02-04, 03-01 | IA e integrações | `specs/03-02-geracao-de-respostas-com-ia.md` |
| 03-03 | Publicação das respostas no Google | 03-02 | IA e integrações | `specs/03-03-publicacao-das-respostas-no-google.md` |
| 03-04 | Teto de custo de IA | 03-02 | IA e integrações | `specs/03-04-teto-de-custo-de-ia.md` |

### Fase 4 · Painel de métricas

Pode andar em paralelo com a Fase 3 assim que 02-03 estiver concluída.

| Nº | Tarefa | Necessita | Área | Spec |
|---|---|---|---|---|
| 04-01 | Cálculo das métricas | 01-02, 02-03 | backend | `specs/04-01-calculo-das-metricas.md` |
| 04-02 | Períodos de aumento drástico | 04-01 | backend | `specs/04-02-periodos-de-aumento-drastico.md` |
| 04-03 | Tela do painel | 01-03, 04-01, 04-02 | frontend | `specs/04-03-tela-do-painel.md` |

### Fase 5 · Convites, privacidade e lançamento

| Nº | Tarefa | Necessita | Área | Spec |
|---|---|---|---|---|
| 05-01 | Convites | 01-04, 02-02 | frontend | `specs/05-01-convites.md` |
| 05-02 | Retenção e exclusão de dados | 02-03, 03-03 | backend | `specs/05-02-retencao-e-exclusao-de-dados.md` |
| 05-03 | Produção e entrega ao cliente | todas as anteriores | IA e integrações | `specs/05-03-producao-e-entrega-ao-cliente.md` |

**Deploy na Vercel e no Supabase (issue #42, sem nome nem número definitivos).** É o último passo do desenvolvimento: até lá o sistema roda local, com o Google e a autenticação simulados. Reúne o que precisa acontecer para rodar de verdade nos dois serviços (variáveis de ambiente, configuração do Supabase Auth, migrações, ambientes e liberação). Ainda não tem spec; a relação com a 05-03 (issue #27) está para ser combinada com o Ivin.

## Dependências de pessoas

| O quê | Quem | Tarefa que espera |
|---|---|---|
| Pedido de acesso à Google Business Profile API e tela OAuth (T-001) | Ivin e cliente | 05-03 (o resto usa o simulado) |
| Tons de voz e tom padrão (ponto 10) | Cliente | 03-01 (usa tons provisórios até lá) |
| Avaliações só com estrelas recebem resposta? (ponto 11) | Cliente | 03-02 |
| Regra de aumento drástico (ponto 17) | Cliente | 04-02 |
| "Respondidos" conta resposta feita pelo dono? (ponto 18) | Cliente | 04-01 |
| Validade do convite e remoção de convidado (ponto 19) | Cliente | 05-01 |
| Estabelecimentos de uma conta excluída (ponto 13) | Cliente | 05-02 |
| Valor do teto mensal de IA (ponto 2 dos requisitos) | Cliente | 03-04 |
| Identidade visual e logo (ponto 16) | Cliente e squad | 01-03 (usa provisória até lá) |
| Metas numéricas de sucesso e próxima versão de pagamentos | Cliente | nenhuma do MVP |

## Pontos em aberto novos

| Nº | Ponto | Depende de |
|---|---|---|
| 17 | O que conta como "aumento drástico" e quais estrelas são positivas e negativas. Há uma proposta em `specs/04-02-periodos-de-aumento-drastico.md`. | Cliente |
| 18 | "Comentários respondidos" inclui os que o dono já tinha respondido no Google, ou só os respondidos pelo Mesa10? | Cliente |
| 19 | Por quanto tempo o convite vale, e se o *root* pode remover um convidado. | Cliente |
