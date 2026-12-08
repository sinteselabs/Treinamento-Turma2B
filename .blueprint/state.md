---
blueprint_state: 1
project: Mesa10
starting_point: start
document_language: pt-BR
developers: 3
documents_at: docs/
tasks_at: docs/plan.md
memory: journal
observability: journal
updated: 2026-12-07T03:49:15Z
updated_by: Claude
---

# Project state

## Project kind

| Fact | Value | Known how |
|---|---|---|
| has-screens | yes | said |
| stores-data | yes | deduced |
| holds-personal-data | yes | said |
| used-by-command-or-code | no | deduced |
| calls-a-model | yes | said |

Deduced: plataforma web SaaS com telas, que guarda avaliações, usuários e estabelecimentos (com dado pessoal) e usa um modelo de IA para responder avaliações do Google.

## Criteria the person declared

- Primeira versão em até um mês depois da aprovação da proposta e do início do desenvolvimento.
- Teto de R$ 1.500 por mês para a aplicação, hospedagem e IA incluídas (lido como um teto único; a confirmar).
- Baixo custo.
- Disponível em todo o Brasil, no navegador do computador e do celular.
- O cliente mantém o sistema depois da entrega.
- A IA não recebe dado pessoal: o nome do autor vira "[nome]" e o e-mail é descartado.
- Pode usar GitHub, Langfuse, Lore e agente de código.
- Volume esperado: 50 a 100 comentários por semana (confirmado pelo cliente).

## Steps

| Step | Situation | Main questions |
|---|---|---|
| system-description | closed | 4 of 4 |
| requirements | closed | 3 of 3 |
| modeling | closed | 4 of 4 |
| architecture | closed | 4 of 4 |
| plan | closed | 3 of 3 |

## Documents

| Document | Situation | Where |
|---|---|---|
| system-description | ready | docs/system-description.md |
| requirements | ready | docs/requirements.md |
| research | ready | docs/research.md |
| architecture | ready | docs/architecture.md |
| decisions | ready | docs/decisions.md |
| plan | ready | docs/plan.md |
| use-cases | ready | docs/use-cases.md |
| data-model | ready | docs/data-model.md |
| data-classification | ready | docs/data-classification.md |
| wireframes | ready | docs/wireframes.md |
| design | ready | docs/design.md |
| ai-features | ready | docs/ai-features.md |
| test-plan | ready | docs/test-plan.md |
| playbooks | ready | docs/playbooks/ |

## Main questions

### system-description

- [x] Que problema o sistema resolve, e para quem
- [x] O que a pessoa quer conseguir com ele
- [x] Como ele chega a quem usa
- [x] O que fica fora da primeira versão

### requirements

- [x] O que cada tipo de usuário precisa conseguir fazer
- [x] O que limita o projeto: verba, prazo, lei, o que já é usado
- [x] Como saber que deu certo

### modeling

- [x] As jornadas que não podem dar errado
- [x] O que o sistema guarda, se há dado pessoal e se entra dado que já existe
- [x] Quais são as telas principais e se já existe identidade visual
- [x] O que a IA faz no produto e o que o produto faz quando ela erra

### architecture

- [x] Stack
- [x] Hospedagem
- [x] Tratamento de dado pessoal
- [x] Custos de IA e do intermediador de pagamentos

### plan

- [x] O que vem primeiro
- [x] Como o trabalho é verificado e entregue
- [x] Quem faz o quê

## Refinement questions left for later

None yet.

## Answers

### system-description · Base do projeto

Documentos em português do Brasil. Os quatro do squad (Ivin, Lanna, Clarice, Eduardo) desenvolvem juntos, então o projeto terá playbooks por papel.

### system-description · O que o documento de descoberta respondeu

Problema: donos de estabelecimentos têm gargalo e desgaste para acompanhar e responder avaliações do Google, por falta de tempo e volume. Objetivo: centralizar a gestão, responder com IA em tons personalizados e mostrar métricas para insights. Entrega: plataforma SaaS no navegador, no computador e no celular, de baixo custo. Fora da primeira versão: integração com outras redes sociais e com as vendas do estabelecimento. Documento de descoberta de 16/11/2026, conduzido por Ivin Vaz Braga Santos, com estado Proposta.

### requirements · O que o documento de descoberta respondeu

O dono do estabelecimento (usuário root) registra estabelecimentos, escolhe o tom da IA e convida usuários. O convidado só vê métricas e não mexe no tom. O dono do sistema administra assinaturas, pagamentos e acessos. Cada requisito do documento tem critério de "passa quando". Limites: ver "Criteria the person declared". Suposições ainda não confirmadas pelo cliente: perfil no Google Business Profile em cada estabelecimento e uso de um intermediador de pagamentos.

### requirements · Requisitos não funcionais deduzidos (a corrigir se estiverem errados)

Idioma: português. Acessibilidade: WCAG 2.2 nível AA. Dispositivos: navegadores atuais no computador e no celular. Velocidade: telas principais em até 3 segundos. Disponibilidade: 99% ao mês.

### requirements · Sucesso

O sucesso é aumentar as respostas dadas aos comentários, gerar insights úteis pelas métricas e permitir personalização pelo tom da IA. As metas numéricas ainda dependem do cliente e ficam como refinamento posterior.

### modeling · Reconstruído dos documentos existentes e da sessão anterior

As jornadas críticas estão em `docs/use-cases.md`; os dados e a classificação em `docs/data-model.md` e `docs/data-classification.md`; as telas em `docs/wireframes.md`. A IA responde em português, sem aprovação prévia; o dono não edita nem apaga respostas. Esses pontos foram confirmados pelo resumo da sessão anterior e registrados em `docs/ai-features.md`.

### architecture · Decisões 1 a 3

O Mesa10 usará um projeto próprio no Google Cloud, com autorização OAuth dos donos, e desenvolvimento contra um Google simulado enquanto a aprovação da API estiver pendente. O stack é TypeScript de ponta a ponta com Next.js, PostgreSQL e tarefas agendadas. A hospedagem será Vercel e Supabase, ambos em São Paulo.

### architecture · Decisões 4 a 6

O modelo escolhido é Claude Haiku 5.5. Os dados pessoais seguem minimização, retenção limitada, controle de acesso e proteção desde a concepção; nome e e-mail não vão para a IA. Assinaturas e pagamentos, inclusive a escolha do intermediador, saem da primeira versão e ficam abertos para a próxima.

### plan · Ordem, revisão e papéis

O primeiro incremento registra estabelecimentos e recebe avaliações. Todo PR terá revisão alternada por alguém que não seja seu autor. Ivin é líder e responde por arquitetura, requisitos, pipelines de IA e integrações; Lanna e Eduardo direcionam e supervisionam o desenvolvimento assistido por IA no frontend e backend.

### plan · Tarefas do MVP (2026-11-26)

A pessoa usuária pediu as tarefas do MVP inteiro. O plano passou a ter 5 fases e 18 tarefas, com uma spec cada em `docs/specs/`. As antigas 01-02 (cadastro e OAuth) e 01-03 (recepção) viraram 02-02 e 02-04; nenhuma tinha começado. A nova 01-03 é o design system e a 01-04 é a autenticação. Cada spec gera uma ou mais issues no GitHub (seção "Divisão em issues" quando a spec é grande). D-007 decidida por Erick: Supabase Auth com link por e-mail.

### plan · Execução das issues (2026-12-04 a 2026-12-06)

Eduardo definiu: no máximo 200 linhas por commit e no mínimo 3 issues por PR (regra 8 do `AGENTS.md`). Eduardo definiu que uma issue está bloqueada quando o campo "blocked-by" do GitHub ou o "Necessita" do texto cita uma issue aberta, e que issues bloqueadas não são feitas. A #7 (01-03a), a #8 (01-03b) e a #9 (01-04) foram feitas como exceções autorizadas por ele. A #5 continua aberta: a Vercel segue pendente.

## Decisions

- D-001 · Acesso à Google Business Profile API por OAuth no projeto do Mesa10 · decided
- D-002 · Stack TypeScript com Next.js, PostgreSQL e tarefas agendadas · decided
- D-003 · Hospedagem na Vercel e no Supabase, em São Paulo · decided
- D-004 · Modelo Claude Haiku 5.5 · decided
- D-005 · Minimização e proteção de dados pessoais desde a concepção · decided
- D-006 · Intermediador de pagamentos e assinaturas · open
- D-007 · Supabase Auth com link de entrada por e-mail, sem senha · decided
- D-008 · Estabelecimento nunca fica sem root · decided
- D-009 · Id do usuário vem do Supabase Auth · decided
- D-010 · Identificador de chave na credencial cifrada · decided
- D-011 · Convites sem repetição · decided

## Open points

- Metas numéricas de sucesso. Depende do cliente.
- Intermediador de pagamentos e modelo de assinatura: fora da primeira versão; depende do cliente na próxima versão.
- Perfil no Google Business Profile em cada estabelecimento: não confirmado. Depende do cliente.
- Aprovação da Google Business Profile API e requisitos da tela OAuth; pode afetar o prazo. Depende de teste e do Google.
- Pontos 10, 11, 17, 18 e 19 (tons, avaliações só com estrelas, aumento drástico, "respondidos", convites). Dependem do cliente; ver `docs/plan.md`.

## Next question

Nenhuma pergunta de planejamento pendente. A #34 (correções da 01-02), a 01-03 (#7, #8) e a 01-04 (#9) estão num PR único, o #39, que substitui os #35, #36, #37 e #38. A 01-04 usa o provedor simulado até o projeto Supabase existir. O #39 aguarda revisão por alguém além de Eduardo. A 01-01d (#5) segue parcial: falta a Vercel. Próximo passo: revisar e integrar o #39. O `blueprint check` aponta Q-02 e Q-04 sem linha no plano de testes.
