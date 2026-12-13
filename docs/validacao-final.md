# Validação final do MVP

> **Em resumo:** em 2026-12-13, com as issues #27, #28, #29, #30 e #42 integradas, todo o código do MVP está escrito e as 18 specs estão entregues. Lint, formato, tipos e os testes passam localmente. O que falta não é código: são ações nos painéis da Vercel, do Supabase e do Google, o teste com uma conta Google real (T-001) e medições depois do lançamento. Todas as decisões do cliente estão fechadas.

## Como foi conferido

- Leitura do "Concluído quando" de cada spec em `docs/specs/` e das linhas do plano de testes (`docs/test-plan.md`).
- Requisitos de `docs/requirements.md` (FR e NFR) conferidos contra as specs e o código.
- Rodada local na branch `feat/27-30-42-producao-e-entrega`, com PostgreSQL 16 local (o CI da organização estava bloqueado por cobrança):
  - `npm run lint`, `npm run format:check` e `npm run typecheck`: sem erros.
  - `npm run test:unit`: 35 arquivos, 374 testes passaram.
  - `npm run test:integration`: 212 passaram, 6 pulados (contrato com o Google real, que só roda com `GOOGLE_CONTRATO_REAL=1`).
  - `npm run test:e2e`: 46 passaram, 1 pulado (UC-02, que exige variáveis próprias).
  - UC-02 rodado à parte com `CRON_SECRET` e `MESA10_IA=simulado`: passou (avaliação nova vira resposta publicada e conta como respondida).

## Specs

| Spec | Situação | O que ainda falta |
|---|---|---|
| 01-01 Base do projeto | entregue em código | Item 4: a verificação só bloqueia o merge com a proteção da `main` ligada no GitHub, e o CI da organização estava bloqueado por cobrança. Item 6: projetos da Vercel e do Supabase de teste e o plano anotado (T-003). |
| 01-02 a 01-04 | entregues | nada de código |
| 02-01 a 02-03 | entregues | contrato com o Google real (T-001) |
| 02-04 Recepção periódica | entregue em código | Item 1: rodar a cada 15 min no ambiente de teste (T-002). O agendamento está pronto em `db/supabase/agendar-recepcao.sql` (D-018), falta aplicar no Supabase. |
| 03-01 a 03-04 | entregues | nada de código; tons, só estrelas e teto confirmados pelo cliente (pontos 10, 11 e 2) |
| 04-01 Cálculo das métricas | entregue | regra de "Respondidos" do ponto 18 mantida por Ivin em 2026-12-13 |
| 04-02 Aumento drástico | entregue | regra do ponto 17 mantida por Ivin em 2026-12-13 |
| 04-03 Tela do painel | entregue | nada de código |
| 05-01 Convites | entregue | validade do convite do ponto 19 mantida por Ivin em 2026-12-13 |
| 05-02 Retenção e exclusão | entregue | destino dos estabelecimentos de quem sai (ponto 13). O risco da D-016 foi resolvido pela D-019. |
| 05-03 Produção e entrega | entregue em código | Google real (T-001), criação dos projetos, backup, monitor externo e leitor de tela real |

## Requisitos

| Requisito | Situação |
|---|---|
| FR-01 a FR-12 | atendidos pelas specs 01-02 a 05-02, com testes unitários, de integração e de ponta a ponta (UC-01, UC-02, UC-03, UC-05, UC-06). FR-07 e FR-11 seguem regras provisórias (pontos 18 e 19); a do FR-08 (ponto 17) foi mantida por Ivin. |
| FR-13 | fora do MVP (próxima versão, UC-04) |
| NFR-01 Português | atendido |
| NFR-02 WCAG 2.2 AA | axe, teclado e árvore de acessibilidade em todas as telas (`docs/acessibilidade.md`); falta a conferência com NVDA e VoiceOver |
| NFR-03 Navegadores | testes só no Chromium; falta conferir Safari, Firefox e Edge, no computador e no celular |
| NFR-04 3 s em 4G | medição depois do lançamento (T-008) |
| NFR-05 99% ao mês | `/api/saude` e alertas prontos; falta cadastrar o monitor externo e medir |
| NFR-06 Dados pessoais | nome e e-mail não vão à IA nem aos logs (T-005, T-009, D-017). O e-mail também fica no Supabase Auth, como decidido na D-007 e na D-015. |

## Pendências

Ações de quem opera, depois do merge, na issue #62 (passo a passo em `docs/deploy.md`): cobrança do GitHub, projetos da Vercel e do Supabase no plano gratuito (D-020), segredos do ambiente `producao`, proteção da `main`, URLs de retorno do Supabase Auth, SMTP gratuito, agendamento da recepção pelo `pg_cron`, monitor de `/api/saude`, escopos `openid` e `business.manage` na tela OAuth, e o primeiro backup com teste de restauração.

**T-001, na issue #63:** o teste com uma conta Google real, pedido no #56, ainda não foi feito; a D-016 e a D-019 continuam "a testar". Ainda não há conta real nem acesso aprovado à Business Profile API: o pedido e o teste ficam para depois do merge.

Testes que só uma pessoa faz, também na issue #63:

- Leitor de tela real, pelo roteiro de `docs/acessibilidade.md`.
- Navegadores além do Chromium (NFR-03).
- T-002 e T-003 em produção; depois do lançamento, T-004 e T-008.

Decisões do cliente: todas fechadas em 2026-12-13. O cliente definiu o teto de IA em US$ 20 (ponto 2), os tons Formal e Descontraído (ponto 10, migração `0012`) e nenhuma resposta a avaliação sem comentário (ponto 11). Ivin fechou os pontos 13, 17, 18 e 19 mantendo o comportamento atual.

Resolvido depois da primeira validação:

- **Mesmo usuário Google em contas Business diferentes (D-016):** resolvido pela D-019. O consentimento pede `openid`, o Mesa10 guarda o `sub` do usuário Google em `estabelecimentos.usuario_google` (migração `0011`), e a revogação decide por ele.
- **Backup sem custo (D-020):** só planos gratuitos. O backup é uma rotina semanal com `pg_dump`, com a cópia cifrada.

Revisão final do código (2026-12-13), corrigido:

- O disparo manual do deploy (`workflow_dispatch`) passava por cima da Verificação; agora exige uma Verificação verde do mesmo commit.
- A reconexão sem o id do usuário Google mantinha o id antigo; agora grava o novo, ou nulo (D-019).
- Avaliação com texto só de espaços ia para a IA mesmo com "sem comentário, sem resposta"; agora conta como só estrelas.
- Desistência e interrupção da geração e falha de publicação agora alertam a equipe (#28), não só registram no log.
- `/conta` entrou nas rotas internas do proxy.
- A migração `0012` garante um único tom padrão e falha se não achar os dois tons.

Ficou de fora, de propósito: registros antigos sem `usuario_google` (não há dados de produção antes da `0011`); variáveis "Sensitive" vazias aceitas pelo verificador (decisão documentada); alerta a cada subida com configuração errada (documentado no guia); linha de log dupla na rota da recepção (os testes dependem dela).

Riscos conhecidos:

- O backup depende da rotina semanal da equipe.
- Os termos do plano Hobby da Vercel precisam ser conferidos para o uso do cliente.
- A troca da chave de cifra não tem comando para gravar de novo as credenciais (`docs/guia-de-operacao.md`).
- A desconexão de um estabelecimento avisa só o *root*, não a equipe.
- Com o webhook ligado, um problema de configuração de produção gera um alerta a cada subida do servidor.
