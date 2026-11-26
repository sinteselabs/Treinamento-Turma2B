# Períodos de aumento drástico

**Fase:** 4 · Painel de métricas · **Situação:** não iniciada · **Necessita:** 04-01

## O que faz

Encontra, dentro do período escolhido, os trechos em que as avaliações positivas ou negativas subiram de forma drástica, e devolve cada trecho com o tipo, as datas e quantas avaliações a mais vieram.

## O que não faz

- Avisar o dono quando um aumento acontece: não pedido.
- A tela: fica em 04-03.

## Concluído quando

- [ ] A regra de "aumento drástico" confirmada para o ponto 17 está implementada e escrita nesta spec.
- [ ] Positivas e negativas são tratadas em separado, com a divisão por estrelas confirmada no ponto 17.
- [ ] Dias seguidos em aumento viram um único período.
- [ ] Sem aumentos, a lista vem vazia.

## Testes

- **Unitário:** séries de exemplo: sem aumento, um pico de um dia, picos em dias seguidos, pico positivo e negativo no mesmo período, período curto demais para a média.
- **Linhas do plano de testes:** T-011.

## Como é construído

- **Abordagem:** uma função pura sobre a contagem diária de avaliações. Proposta para levar ao cliente (deduzida, ainda não confirmada): positivas são 4 e 5 estrelas, negativas são 1 e 2; um dia é de aumento quando tem pelo menos o dobro da média dos 7 dias anteriores e pelo menos 3 avaliações daquele tipo.
- **Risco:** a regra não veio do cliente. Se ele não responder até o início da tarefa, implementar a proposta com os números em configuração, para trocar sem mudar código.

## Onde no código

Área planejada: Métricas (`src/metrics/`).

## Vem de

UC-03, FR-08.

## Resultado da entrega

A escrever na entrega.

## Como testar

A escrever na entrega.
