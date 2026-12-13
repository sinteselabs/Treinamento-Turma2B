# Retenção e exclusão de dados

**Fase:** 5 · Convites, privacidade e lançamento · **Situação:** entregue, em revisão (ponto 13 fechado: Ivin manteve o comportamento atual em 2026-12-13 (revisão do PR #58)) · **Necessita:** 02-03, 03-03

## O que faz

Faz valer os prazos de D-005: uma rotina diária apaga avaliações e respostas com mais de 90 dias, e o usuário pode excluir a própria conta, o que remove nome e e-mail. Também confere que nenhum dado pessoal sobra em logs do sistema.

## O que não faz

- O que acontece com os estabelecimentos de um *root* que exclui a conta: ponto 13, fechado por Ivin em 2026-12-13 mantendo a regra atual: a exclusão é recusada enquanto a pessoa for *root* de algum estabelecimento, com o motivo na tela (deduzido). Se o cliente optar por transferir o *root*, a ordem é rebaixar primeiro e promover depois, na mesma transação (ver spec 02-02, ajuste de 2026-12-04).
- Prazo de backups e pedidos de titulares: ponto 15, depende do cliente.

## Concluído quando

- [x] Uma rotina diária apaga avaliações com data de mais de 90 dias, junto com suas respostas.
- [x] Um teste prova que, após a rotina, nenhuma avaliação com mais de 90 dias continua no banco.
- [x] O usuário exclui a própria conta; nome, e-mail, acessos e convites dele somem.
- [x] Um estabelecimento excluído leva junto avaliações, respostas, credencial, acessos e convites.
- [x] Revisão dos logs de todas as rotas e tarefas: nenhum nome de autor, e-mail ou token aparece.

## Divisão em issues

Cada linha vira uma issue. A coluna "Concluído quando" diz quais itens daquela lista, pela posição, a issue entrega.

| Issue | Entrega | Concluído quando | Necessita |
|---|---|---|---|
| a | Rotina diária de retenção de 90 dias | 1, 2 | nada |
| b | Exclusão de conta e de estabelecimento | 3, 4 | nada |
| c | Revisão de logs sem dados pessoais nem tokens | 5 | nada |

## Testes

- **Integração:** rotina de retenção sobre uma carga com avaliações de 89, 90 e 91 dias; exclusão de conta de convidado; exclusão recusada para *root*.
- **Linhas do plano de testes:** T-005, T-013.

## Onde no código

Áreas planejadas: Dados (`db/`), Tarefas agendadas (`app/api/cron/`), Autenticação (`src/auth/`).

## Vem de

D-005, NFR-06, `docs/data-classification.md`.

## Resultado da entrega

Entregue em 2026-12-11 (#24, #25, #26), num PR só, com as correções da revisão de Ivin (#56, #57).

- **Retenção (#24):** `src/reviews/retencao.ts` (`aplicarRetencao`) apaga, num só comando (#57), as avaliações com data de mais de 90 dias, com as respostas, e as conexões com o Google vencidas (que guardam tokens cifrados). O corte é o da importação (`limiteDeGuarda`): 90 dias exatos ainda ficam. A rota `GET /api/cron/retencao` exige `Authorization: Bearer <CRON_SECRET>`, responde e registra só contagens, e é agendada uma vez por dia às 6h UTC em `vercel.json` (o plano Hobby permite agendamento diário).
- **Exclusão de estabelecimento (#25):** `src/establishments/exclusao.ts` (`excluirEstabelecimento`): só o *root*, conferido também no comando que apaga. A cascata do banco leva avaliações, respostas, credencial, acessos e convites. Depois, a autorização é revogada no Google (`ClienteGoogle.revogar`, no endpoint de revogação do OAuth), só se nenhum estabelecimento restante for do mesmo usuário Google, porque a revogação desfaz a autorização inteira (D-016, #56; o usuário Google vem da D-019, `estabelecimentos.usuario_google`); uma falha do Google ou uma credencial ilegível não impede a exclusão e fica no log.
- **Exclusão de conta (#25):** `src/auth/exclusao.ts` (`excluirConta`) apaga, num só comando, nome, e-mail, acessos, conexões pendentes com o Google e os convites endereçados ao e-mail da pessoa. Enquanto ela for *root* de algum estabelecimento, recusa e diz quais (ponto 13); o gatilho de D-008 é a última barreira. O registro no Supabase Auth fica (D-015).
- **Tela Minha conta (#25):** `app/conta/`, no menu de todos os papéis. Mostra nome e e-mail, os estabelecimentos em que a pessoa é *root* com "Excluir <nome>" e "Excluir minha conta". Cada exclusão pede uma confirmação marcada, que o servidor também confere. Depois de excluir a conta, a sessão é encerrada e "Entrar" avisa "Sua conta foi excluída.".
- **Revisão de logs (#26):** as únicas saídas de log são `src/auth/registro.ts`, `src/google/redacao.ts` e `src/ai/registro.ts`, e as três passam pela limpeza de `src/logs/limpeza.ts` (nenhum e-mail, nem mascarado; campos de nome, e-mail, texto e resposta ocultos; D-017, #57) e pela redação de tokens. Antes, o log da autenticação não ocultava tokens, o do Google não mascarava e-mails e o da IA não limpava nada. Os eventos registrados levam só ids, contagens, motivos e o tipo do erro; as falhas inesperadas das ações de Minha conta também deixam uma linha (#57). Os erros lançados pelo código não levam dado pessoal, e os conflitos de e-mail no banco são tratados com `on conflict`.
- **Testes:** `tests/integration/retencao.test.ts` (89, 90, 90 dias e 1 minuto, 91 dias, conexões vencidas, repetição), `tests/integration/exclusao.test.ts` (conta de convidado, recusa para *root*, estabelecimento com revogação, outro estabelecimento na mesma conta Google, perfil desconhecido, convidado e estranho recusados, falha do Google), `tests/integration/google-simulado.test.ts` (revogar desfaz a conta; nova autorização volta), `tests/integration/google-real-api.test.ts` (revogação), `tests/unit/logs.test.ts` (console só nas saídas de log; nenhuma das quatro funções de log deixa sair e-mail, nome, texto ou token), `tests/unit/avaliacoes-recepcao.test.ts` (rota da retenção sem segredo) e `tests/e2e/conta.spec.ts` (as duas exclusões pela tela, com axe).

Limites: o agendamento diário só vale depois do deploy na Vercel (#5, #42). Um *root* não sai sem excluir os seus estabelecimentos, até o cliente decidir o ponto 13. O e-mail continua no Supabase Auth (D-015).

## Como testar

1. `npm run db:up`, `npm run db:migrate` e `npm test`.
2. Retenção: com `CRON_SECRET` em `.env.local` e `npm run dev`, `curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/retencao` devolve as contagens; sem o cabeçalho, 401.
3. Tela: entre com uma conta (provedor simulado), abra "Minha conta". Como *root*, "Excluir minha conta" não aparece e a tela diz qual estabelecimento excluir antes; marque a confirmação e exclua o estabelecimento; depois exclua a conta e confira o aviso em "Entrar".
4. Logs: com o servidor rodando, os registros `[mesa10:auth]`, `[mesa10:google]`, `[mesa10:ia]` e `[mesa10:alerta]` não mostram e-mail (nem mascarado), nome de autor, texto de avaliação nem token.
