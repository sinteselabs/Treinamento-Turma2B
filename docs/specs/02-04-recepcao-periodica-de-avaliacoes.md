# Recepção periódica de avaliações

**Fase:** 2 · Conexão com o Google e avaliações · **Situação:** não iniciada · **Necessita:** 02-03

## O que faz

Uma tarefa agendada, a cada 15 minutos, busca avaliações novas de todos os estabelecimentos conectados e as grava como "pendentes", prontas para a IA. Se o Google recusar a credencial de um estabelecimento, ele fica desconectado e o *root* vê o aviso.

## O que não faz

- Gerar ou publicar respostas: fica em 03-02 e 03-03.

## Concluído quando

- [ ] A tarefa roda a cada 15 minutos no ambiente de teste (T-002).
- [ ] A rota que a tarefa chama recusa quem não traz o segredo do agendador.
- [ ] Avaliações novas entram como "pendentes"; repetidas são ignoradas sem erro.
- [ ] Uma avaliação nova que já tem resposta do dono no Google não fica pendente.
- [ ] Falha em um estabelecimento não impede os outros, e o que não foi lido é lido na próxima rodada.
- [ ] Duas rodadas ao mesmo tempo não gravam em dobro.
- [ ] Credencial revogada ou expirada marca o estabelecimento como desconectado e mostra ao *root* um aviso com o caminho para reconectar (02-02).
- [ ] A hora da última atualização é atualizada a cada rodada bem-sucedida.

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

A escrever na entrega.

## Como testar

A escrever na entrega.
