# Recepção periódica de avaliações

**Fase:** 2 · Conexão com o Google e avaliações · **Situação:** entregue em parte, em revisão: falta o agendamento no ambiente de teste (item 1) · **Necessita:** 02-03

## O que faz

Uma tarefa agendada, a cada 15 minutos, busca avaliações novas de todos os estabelecimentos conectados e as grava como "pendentes", prontas para a IA. Se o Google recusar a credencial de um estabelecimento, ele fica desconectado e o *root* vê o aviso.

## O que não faz

- Gerar ou publicar respostas: fica em 03-02 e 03-03.

## Concluído quando

- [ ] A tarefa roda a cada 15 minutos no ambiente de teste (T-002).
- [x] A rota que a tarefa chama recusa quem não traz o segredo do agendador.
- [x] Avaliações novas entram como "pendentes"; repetidas são ignoradas sem erro.
- [x] Uma avaliação nova que já tem resposta do dono no Google não fica pendente.
- [x] Falha em um estabelecimento não impede os outros, e o que não foi lido é lido na próxima rodada.
- [x] Duas rodadas ao mesmo tempo não gravam em dobro.
- [x] Credencial revogada ou expirada marca o estabelecimento como desconectado e mostra ao *root* um aviso com o caminho para reconectar (02-02).
- [x] A hora da última atualização é atualizada a cada rodada bem-sucedida.

## Testes

- **Unitário:** decisão de situação de uma avaliação nova (pendente ou já respondida pelo dono).
- **Integração:** rodadas contra o Google simulado: avaliações novas, repetidas, paginação, falha temporária, credencial revogada e duas rodadas simultâneas.
- **Linhas do plano de testes:** T-002, T-014.

## Como é construído

- **Abordagem:** rota protegida chamada pelo agendador da Vercel (Cron Jobs) ou pelo `pg_cron` do Supabase, o que o plano contratado em 01-01 permitir. Uma trava por estabelecimento impede rodadas sobrepostas.
- **O que toca que outros usam:** a fila de avaliações pendentes, consumida por 03-02.
- **Risco:** o limite de tarefas agendadas do plano da Vercel. Confirmado em 01-01 (T-003).

## Onde no código

Áreas planejadas: Avaliações (`src/reviews/`), Tarefas agendadas (`app/api/cron/`).

## Vem de

UC-02 (passo 1), FR-04, D-001, D-002.

## Resultado da entrega

**02-04 (issue #14), 2026-12-08.** Itens 2 a 8 concluídos. O item 1 depende do ambiente de teste, que ainda não existe (#5, #42).

- `app/api/cron/recepcao/route.ts`: rota `GET` que o agendador chama. Sem `Authorization: Bearer <CRON_SECRET>`, responde 401 sem tocar no banco (`src/reviews/agendador.ts`, comparação em tempo constante; segredo com menos de 16 caracteres é recusado; espaços e quebra de linha nas pontas do segredo são ignorados). A resposta é só o resumo da rodada, sem dado pessoal.
- `src/reviews/recepcao.ts`: a rodada percorre os estabelecimentos conectados, um por vez. Lê do Google desde a última atualização menos 15 minutos de margem (nunca antes de 90 dias) e grava com a rotina da 02-03: nova entra "pendente"; se o dono já respondeu no Google, "respondida" (com `respondida_pelo_dono`). Repetidas não duplicam.
- Uma pendente que o dono responde depois no Google sai da fila (vira "respondida"), para a IA não substituir a resposta dele.
- Trava com vencimento por estabelecimento, gravada no banco (`lendo_ate`, migração 0007): um único `update` pega a trava se ela estiver vazia ou vencida; uma segunda rodada ao mesmo tempo pula o estabelecimento ocupado e registra o id dele no log. Vence em 5 minutos, mais que o limite da rota (60 s) e menos que o intervalo entre rodadas, e só é solta por quem a pegou. Substituiu a trava de aconselhamento da sessão, que ficava presa com o pooler do Supabase em modo transação (revisão do #46, #47). Com isso, a rota serve com qualquer `DATABASE_URL`, direta ou pelo pooler. Solta, a trava guarda a hora da última tentativa, e a rodada começa por quem foi tentado há mais tempo: uma rodada cortada pelo limite da rota, ou uma importação parada, não deixa sempre os mesmos para trás.
- Falha temporária num estabelecimento não para os outros e não avança a hora da última atualização: a próxima rodada lê de novo o que faltou. A hora só avança numa leitura completa, e é a do começo da leitura.
- Credencial revogada ou expirada marca o estabelecimento como desconectado; ele sai das rodadas. O Painel mostra ao *root* o aviso "O Google recusou o acesso a <nome>" com o link "Reconectar <nome>" (`/estabelecimentos/novo?reconectar=<id>`, da 02-02). O convidado não vê o aviso.
- Importação inicial não concluída (02-03) é continuada pela rodada da página onde parou, até 10 páginas por rodada: não conta como falha e não toma o tempo dos outros estabelecimentos (#47). Se ela falhar na rodada, conta como desconectado (credencial revogada) ou como falha com o motivo no log.
- Avaliação criada antes do começo da importação e ainda não guardada (editada no meio de uma importação de várias rodadas e pulada por ela) entra como antiga, não vai à IA.
- `CRON_SECRET` em `.env.example`.
- Testes: `tests/unit/avaliacoes-recepcao.test.ts` (situação de uma nova, desde quando ler, segredo, rota recusa sem segredo), `tests/integration/avaliacoes-recepcao.test.ts` (novas, já respondida pelo dono, repetidas, paginação, pendente respondida depois, falha num estabelecimento, revogada, importação continuada, importação longa em várias rodadas, trava em vigor e vencida, duas rodadas simultâneas) e o aviso no Painel em `tests/e2e/registro-estabelecimento.spec.ts`.

Limites: o agendamento não foi configurado. O Cron da Vercel no plano Hobby só roda uma vez por dia (um `vercel.json` com intervalo de 15 minutos faz o deploy falhar nesse plano); a cada 15 minutos exige o plano Pro ou o `pg_cron` do Supabase chamando a rota. A escolha depende do plano contratado em 01-01 (#5, #42, T-003). Avaliações que chegam enquanto a importação inicial não terminou entram como "antigas".

## Como testar

1. `npm run db:up` e `npm run db:migrate`.
2. `npx vitest run tests/unit/avaliacoes-recepcao.test.ts tests/integration/avaliacoes-recepcao.test.ts`: 13 testes passam.
3. Manual: com `CRON_SECRET` em `.env.local` e `npm run dev`, registrar o estabelecimento simulado e chamar `curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/recepcao`: devolve o resumo da rodada. Sem o cabeçalho, 401.
