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
updated: 2026-12-13T18:45:00Z
updated_by: Claude Code (a pedido de Ivin)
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

### plan · Execução das issues #41, #10, #11 e #12 (2026-12-08)

Ivin pediu a execução da #41 (ajustes de baixa gravidade da revisão do PR #39, sobre #34, #7, #8 e #9), da #10 (02-01, cliente Google e Google simulado), da #11 (02-02a, fluxo OAuth e registro do estabelecimento) e da #12 (02-02b, reconexão de estabelecimento desconectado). Com isso, as specs 02-01 e 02-02 estão concluídas: o dono registra e reconecta estabelecimentos pelo OAuth contra o Google simulado (`MESA10_GOOGLE=simulado`, consentimento em `/dev/google/consentimento`). Ivin decidiu D-012 (HTTP do Google com `fetch` nativo, sem dependência nova) e D-013 (o `state` do OAuth e os tokens recebidos do Google ficam numa tabela temporária, `conexoes_google_pendentes`, até a escolha do perfil). O trabalho foi feito por uma execução paralela do Playmaker (run `b20261208-025949`), um worker por issue, com commits de até 200 linhas, e tudo vai num PR único da branch `feat/41-10-11-12-google-oauth` para a `main`. Ivin decidiu também que o tom padrão em produção fica para a 03-01, por migração, antes do deploy. As escolhas que os agentes fizeram e que pedem confirmação estão nos diários `.blueprint/journal/sessions/2026-12-08-*`.

### plan · Execução das issues #13, #14 e #15 (2026-12-09)

Eduardo pediu a #13 (02-03, importação inicial), a #14 (02-04, recepção periódica) e a #15 (03-01, Tom da IA) num PR único. Entregues na branch `feat/13-14-15-avaliacoes-e-tom`: a importação dos últimos 90 dias depois do registro, a rodada de recepção com a rota `/api/cron/recepcao` protegida por `CRON_SECRET` e o aviso de desconectado no Painel, e a tela Tom da IA com os tons provisórios criados pela migração `0006`. Falta o agendamento a cada 15 minutos, que depende do plano contratado. As escolhas do agente que pedem confirmação estão em `.blueprint/journal/sessions/2026-12-09-0120-claude-code.md`.

### plan · Correções da revisão do PR #46: #47 e #48 (2026-12-10)

Ivin revisou o PR #46 e abriu a #47 (trava de sessão da recepção e importação que recomeçava da página 1) e a #48 (teste que gravava `CRON_SECRET="undefined"`). Eduardo pediu as duas na mesma branch e no mesmo PR. A trava passou a ser gravada no banco com vencimento (`lendo_ate`, migração 0007), e a rota funciona com qualquer conexão, inclusive o pooler do Supabase. A importação retoma da página guardada, até 10 páginas por rodada da recepção. Depois, a pedido de Eduardo, o agente revisou o PR inteiro e corrigiu 8 achados na mesma branch: a importação do registro passou a respeitar a trava, a rodada alterna a fila pela última tentativa, o corte de 90 dias é contado de agora, a avaliação pulada pela importação entra como antiga, e quatro ajustes menores. As escolhas do agente que pedem confirmação estão em `.blueprint/journal/sessions/2026-12-10-0050-claude-code.md`.

### plan · Execução das issues #24, #25 e #26 (2026-12-11)

Eduardo pediu a 05-02 inteira: #24 (retenção de 90 dias), #25 (exclusão de conta e de estabelecimento) e #26 (revisão de logs), num PR só, na branch `feat/24-25-26-retencao-e-exclusao`. Ele decidiu D-015 (a exclusão de conta apaga só o banco do Mesa10, sem a chave secreta do Supabase), a tela Minha conta (`/conta`) com as duas exclusões, e revogar no Google o acesso de um estabelecimento excluído. Até o ponto 13, um *root* exclui os estabelecimentos antes de excluir a conta. Na revisão, Ivin abriu a #56 e a #57, feitas no mesmo PR: a revogação no Google só acontece quando nenhum outro estabelecimento usa a mesma conta (D-016), e os logs não levam mais e-mail, nem mascarado (D-017, decidido por Eduardo). As escolhas do agente que pedem confirmação estão em `.blueprint/journal/sessions/2026-12-11-2320-claude-code.md`.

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
- D-012 · HTTP do Google com `fetch` nativo · decided
- D-013 · Conexão com o Google pendente numa tabela temporária · decided
- D-014 · 403 do Google só vale revogação com motivo de autorização · decided
- D-015 · Exclusão de conta apaga só o banco do Mesa10 · decided
- D-016 · Revogar no Google só quando a conta não tem outro estabelecimento · decided
- D-017 · Logs sem e-mail, nem mascarado · decided
- D-018 · Recepção a cada 15 minutos pelo pg_cron do Supabase · decided
- D-019 · Guardar o usuário Google que autorizou, para decidir a revogação · decided
- D-020 · Só planos gratuitos dos serviços · decided

## Open points

- Metas numéricas de sucesso. Depende do cliente.
- Intermediador de pagamentos e modelo de assinatura: fora da primeira versão; depende do cliente na próxima versão.
- Perfil no Google Business Profile em cada estabelecimento: não confirmado. Depende do cliente.
- Aprovação da Google Business Profile API e requisitos da tela OAuth; pode afetar o prazo. Depende de teste e do Google.
- Pontos do cliente: todos fechados em 2026-12-13. Teto de IA de US$ 20 (ponto 2), tons Formal e Descontraído (ponto 10, migração `0012`), sem resposta a avaliação só com estrelas (ponto 11); os pontos 13, 17, 18 e 19 mantêm o comportamento atual (Ivin).
- 403 do Google (#45, D-014): só vira `credencial-revogada` com motivo de autorização no corpo; os outros 403 viram `sem-permissao` e não desconectam. Decidido por Ivin e implementado na branch do PR #43.
- Agendamento da recepção a cada 15 minutos (02-04, T-002): pelo `pg_cron` do Supabase (D-018, `db/supabase/agendar-recepcao.sql`), aplicado à mão depois do deploy (#62).
- Retenção (05-02): agendada uma vez por dia em `vercel.json`; só vale depois do deploy (#62). O e-mail de uma conta excluída fica no Supabase Auth (D-015).

## Next question

Nenhuma pergunta de planejamento pendente. Todo o código do MVP está no PR #58 (branch `feat/27-30-42-producao-e-entrega`, issues #27, #28, #29, #30 e #42), com as correções da revisão de Eduardo (#64, #65), aguardando nova revisão. Depois do merge: produção na Vercel e no Supabase (#62) e os testes manuais com a conta Google real, T-001 (#63).
