# Teto de custo de IA

**Fase:** 3 · Resposta automática com IA · **Situação:** entregue, em revisão (valor do teto provisório até o ponto 2) · **Necessita:** 03-02

## O que faz

Impede que o gasto com IA passe do teto mensal. Antes de cada geração, o sistema confere o uso do mês; ao chegar ao teto, pausa as respostas novas, as avaliações continuam pendentes e a equipe do dono do sistema é avisada. No mês seguinte as respostas voltam sozinhas.

## O que não faz

- Definir o valor do teto: vem de configuração, e o valor depende do cliente (ponto 2 dos requisitos).
- Painel de custos: não pedido na primeira versão.

## Concluído quando

- [x] O teto mensal é lido de configuração.
- [x] Ao atingir o teto, nenhuma nova chamada ao modelo é feita no mês, e as avaliações ficam pendentes.
- [x] A equipe é avisada uma vez quando o teto é atingido, e opcionalmente ao chegar a 80%.
- [x] Na virada do mês, as pendentes voltam a ser respondidas.
- [x] Duas gerações ao mesmo tempo não ultrapassam o teto por corrida.

## Testes

- **Unitário:** decisão de gerar ou pausar a partir do uso do mês e do teto; virada do mês no fuso de São Paulo.
- **Integração:** com o modelo simulado, a geração para no teto e volta no mês seguinte.
- **Linhas do plano de testes:** T-004, T-015.

## Como é construído

- **Abordagem:** reservar o custo estimado antes da chamada e acertar com o custo real depois, numa atualização atômica do registro do mês.
- **Risco:** como avisar a equipe sem interface administrativa. O aviso usa o envio de e-mail decidido em D-007 para um endereço configurado; até lá, um registro de alerta no log da Vercel.

## Onde no código

`src/ai/teto.ts` (decisão, reserva, acerto e avisos), `src/ai/uso.ts` (mês de São Paulo e leitura do uso), `src/ai/custo.ts` (estimativa) e a migração `db/migrations/0009_avisos_do_teto_de_ia.sql`.

## Vem de

UC-02 (teto de custo), `docs/ai-features.md` (Limites), D-004.

## Resultado da entrega

**03-04 (issue #19), 2026-12-10.** Os cinco itens concluídos.

- **Teto.** `MESA10_IA_TETO_MENSAL_USD`, em dólares (o fornecedor cobra em dólar; não há câmbio a configurar). Vazio vale **US$ 50, valor provisório, a confirmar com o cliente (ponto 2)**, documentado em `.env.example`.
- **Reserva e acerto.** Antes de cada chamada, `reservar` soma ao registro do mês uma estimativa que nunca fica abaixo do custo real (entrada contada a 2 caracteres por token, mais a saída máxima de 400 tokens), num único `insert ... on conflict do update ... where`, que só passa se o mês não estiver pausado e a soma couber no teto. A linha do mês fica travada durante o comando: duas gerações ao mesmo tempo não passam do teto. Depois da chamada, `acertar` troca a reserva pelo custo real e soma os tokens. Falha sem cobrança devolve a reserva; na demora, a reserva fica como gasto, porque a chamada pode ter sido cobrada. O acerto acontece uma vez só: se ele falhar depois de uma chamada bem-sucedida, o erro sobe e a reserva nunca é devolvida duas vezes.
- **Pausa.** Sem espaço para a reserva, o mês fica pausado (`aviso_teto_em`): nenhuma chamada nova ao modelo até a virada, mesmo para uma avaliação menor. A avaliação volta para a fila sem contar tentativa, e a rodada para de gerar. As já geradas continuam sendo publicadas.
- **Avisos.** Registro de alerta no log (`[mesa10:alerta]`, via `console.warn`), uma vez por mês: ao chegar a 80% do teto e ao atingir o teto. O envio por e-mail ainda não existe (D-007).
- **Virada.** O mês é o de São Paulo (`America/Sao_Paulo`): 01/12 às 02:59 em UTC ainda é novembro. Um mês novo tem registro novo, sem pausa: as pendentes voltam sozinhas.
- **Aumentar o teto no meio do mês** não tira a pausa sozinho: é preciso limpar `aviso_teto_em` do mês em `uso_ia` (`update uso_ia set aviso_teto_em = null where mes = '<AAAA-MM-01>'`).
- **Testes.** `tests/unit/ia-teto.test.ts` (decisão e virada no fuso de São Paulo) e `tests/integration/ia-teto.test.ts` (para no teto com os dois avisos uma vez, avaliações pendentes sem tentativa, pausado até 02:59 UTC do dia 1 e de volta às 03:00, demora e falha, acerto que falha depois da chamada, duas gerações em conexões diferentes); `tests/integration/ia-rodada.test.ts` (rodada pausada pelo teto não chama o modelo).

## Como testar

1. `npm run db:up` e `npm run db:migrate` (aplica a `0009`).
2. `npx vitest run --project unit tests/unit/ia-teto.test.ts` e `npx vitest run --project integration tests/integration/ia-teto.test.ts`: todos passam.
3. Manual: em `.env.local`, `MESA10_IA_TETO_MENSAL_USD=0`, `MESA10_IA=simulado` e `CRON_SECRET`; deixe uma avaliação pendente e chame a rota do agendador (ver 03-03). A resposta mostra `"pausadaPeloTeto": true`, nenhuma resposta é gerada e o terminal mostra uma linha `[mesa10:alerta] teto de IA atingido`. Chamando de novo, a linha não se repete.
