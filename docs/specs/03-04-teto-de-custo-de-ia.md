# Teto de custo de IA

**Fase:** 3 · Resposta automática com IA · **Situação:** não iniciada · **Necessita:** 03-02

## O que faz

Impede que o gasto com IA passe do teto mensal. Antes de cada geração, o sistema confere o uso do mês; ao chegar ao teto, pausa as respostas novas, as avaliações continuam pendentes e a equipe do dono do sistema é avisada. No mês seguinte as respostas voltam sozinhas.

## O que não faz

- Definir o valor do teto: vem de configuração, e o valor depende do cliente (ponto 2 dos requisitos).
- Painel de custos: não pedido na primeira versão.

## Concluído quando

- [ ] O teto mensal é lido de configuração.
- [ ] Ao atingir o teto, nenhuma nova chamada ao modelo é feita no mês, e as avaliações ficam pendentes.
- [ ] A equipe é avisada uma vez quando o teto é atingido, e opcionalmente ao chegar a 80%.
- [ ] Na virada do mês, as pendentes voltam a ser respondidas.
- [ ] Duas gerações ao mesmo tempo não ultrapassam o teto por corrida.

## Testes

- **Unitário:** decisão de gerar ou pausar a partir do uso do mês e do teto; virada do mês no fuso de São Paulo.
- **Integração:** com o modelo simulado, a geração para no teto e volta no mês seguinte.
- **Linhas do plano de testes:** T-004, T-015.

## Como é construído

- **Abordagem:** reservar o custo estimado antes da chamada e acertar com o custo real depois, numa atualização atômica do registro do mês.
- **Risco:** como avisar a equipe sem interface administrativa. O aviso usa o envio de e-mail decidido em D-007 para um endereço configurado; até lá, um registro de alerta no log da Vercel.

## Onde no código

Área planejada: IA (`src/ai/`).

## Vem de

UC-02 (teto de custo), `docs/ai-features.md` (Limites), D-004.

## Resultado da entrega

A escrever na entrega.

## Como testar

A escrever na entrega.
