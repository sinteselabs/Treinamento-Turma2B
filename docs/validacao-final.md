# Validação final do MVP

> **Em resumo:** em 2026-12-13, com as issues #27, #28, #29, #30 e #42 integradas, todo o código do MVP está escrito e as 18 specs estão entregues. Lint, formato, tipos e os testes passam localmente. O que falta não é código: são ações nos painéis da Vercel, do Supabase e do Google, o teste com uma conta Google real (T-001), decisões do cliente e medições depois do lançamento.

## Como foi conferido

- Leitura do "Concluído quando" de cada spec em `docs/specs/` e das linhas do plano de testes (`docs/test-plan.md`).
- Requisitos de `docs/requirements.md` (FR e NFR) conferidos contra as specs e o código.
- Rodada local na branch `feat/27-30-42-producao-e-entrega`, com PostgreSQL 16 local (o CI da organização estava bloqueado por cobrança):
  - `npm run lint`, `npm run format:check` e `npm run typecheck`: sem erros.
  - `npm run test:unit`: 35 arquivos, 374 testes passaram.
  - `npm run test:integration`: 208 passaram, 6 pulados (contrato com o Google real, que só roda com `GOOGLE_CONTRATO_REAL=1`).
  - `npm run test:e2e`: 46 passaram, 1 pulado (UC-02, que exige variáveis próprias).
  - UC-02 rodado à parte com `CRON_SECRET` e `MESA10_IA=simulado`: passou (avaliação nova vira resposta publicada e conta como respondida).

## Specs

| Spec | Situação | O que ainda falta |
|---|---|---|
| 01-01 Base do projeto | entregue em código | Item 4: a verificação só bloqueia o merge com a proteção da `main` ligada no GitHub, e o CI da organização estava bloqueado por cobrança. Item 6: projetos da Vercel e do Supabase de teste e o plano anotado (T-003). |
| 01-02 a 01-04 | entregues | nada de código |
| 02-01 a 02-03 | entregues | contrato com o Google real (T-001) |
| 02-04 Recepção periódica | entregue em código | Item 1: rodar a cada 15 min no ambiente de teste (T-002). O agendamento está pronto em `db/supabase/agendar-recepcao.sql` (D-018), falta aplicar no Supabase. |
| 03-01 a 03-04 | entregues | valores provisórios do cliente: tons (ponto 10), só estrelas (ponto 11), teto de IA (ponto 2) |
| 04-01 Cálculo das métricas | entregue com regra provisória | "Respondidos" segue a regra a confirmar no ponto 18 |
| 04-02 Aumento drástico | entregue com regra proposta | regra e divisão por estrelas a confirmar no ponto 17 |
| 04-03 Tela do painel | entregue | nada de código |
| 05-01 Convites | entregue | validade provisória até o ponto 19 |
| 05-02 Retenção e exclusão | entregue | destino dos estabelecimentos de quem sai (ponto 13); risco da D-016 abaixo |
| 05-03 Produção e entrega | entregue em código | Google real (T-001), criação dos projetos, backup, monitor externo e leitor de tela real |

## Requisitos

| Requisito | Situação |
|---|---|
| FR-01 a FR-12 | atendidos pelas specs 01-02 a 05-02, com testes unitários, de integração e de ponta a ponta (UC-01, UC-02, UC-03, UC-05, UC-06). FR-07, FR-08 e FR-11 seguem regras provisórias (pontos 17, 18 e 19). |
| FR-13 | fora do MVP (próxima versão, UC-04) |
| NFR-01 Português | atendido |
| NFR-02 WCAG 2.2 AA | axe, teclado e árvore de acessibilidade em todas as telas (`docs/acessibilidade.md`); falta a conferência com NVDA e VoiceOver |
| NFR-03 Navegadores | testes só no Chromium; falta conferir Safari, Firefox e Edge, no computador e no celular |
| NFR-04 3 s em 4G | medição depois do lançamento (T-008) |
| NFR-05 99% ao mês | `/api/saude` e alertas prontos; falta cadastrar o monitor externo e medir |
| NFR-06 Dados pessoais | nome e e-mail não vão à IA nem aos logs (T-005, T-009, D-017). O e-mail também fica no Supabase Auth, como decidido na D-007 e na D-015. |

## Pendências

Ações de quem opera (passo a passo em `docs/deploy.md`):

1. Criar os projetos da Vercel e do Supabase em São Paulo, cadastrar as variáveis e os segredos do GitHub (ambiente `producao`) e ligar a proteção da `main`.
2. Decidir o plano do Supabase: o backup do banco pedido na 05-03 exige o Pro (custo).
3. Aplicar `db/supabase/agendar-recepcao.sql` e conferir as rodadas de 15 minutos (T-002).
4. Configurar o SMTP próprio do Supabase Auth antes de abrir aos clientes (D-007).
5. Cadastrar o monitor externo de `/api/saude` e, se quiser, o `MESA10_ALERTA_WEBHOOK`.

Testes que só uma pessoa faz:

6. **T-001:** o teste com uma conta Google real, pedido no #56, ainda não foi feito. A D-016 continua "a testar". Depende da aprovação de acesso à Business Profile API.
7. Conferência com leitor de tela real, pelo roteiro de `docs/acessibilidade.md`.
8. Navegadores além do Chromium (NFR-03).
9. Depois do lançamento: qualidade das respostas e custo (T-004) e velocidade (T-008).

Decisões do cliente: pontos 2, 10, 11, 13, 17, 18 e 19 (`docs/plan.md`, "Pontos em aberto").

Riscos conhecidos:

- **Mesmo usuário Google em contas Business diferentes (D-016).** Dois locais em contas Business diferentes, autorizados pelo mesmo usuário Google, não são reconhecidos como a mesma conta, e excluir um pode revogar a autorização do outro. Nenhuma das issues finais mexe nisso. A alternativa registrada na D-016 é guardar o id da conta Google em `estabelecimentos` na autorização; vale uma issue nova se o cliente tiver esse caso.
- A troca da chave de cifra não tem comando para gravar de novo as credenciais (`docs/guia-de-operacao.md`).
- A desconexão de um estabelecimento avisa só o *root*, não a equipe.
- Com o webhook ligado, um problema de configuração de produção gera um alerta a cada subida do servidor.
