# Períodos de aumento drástico

**Fase:** 4 · Painel de métricas · **Situação:** entregue; regra do ponto 17 mantida como proposta por Ivin em 2026-12-13 · **Necessita:** 04-01

## O que faz

Encontra, dentro do período escolhido, os trechos em que as avaliações positivas ou negativas subiram de forma drástica, e devolve cada trecho com o tipo, as datas e quantas avaliações a mais vieram.

## O que não faz

- Avisar o dono quando um aumento acontece: não pedido.
- A tela: fica em 04-03.

## Concluído quando

- [x] A regra de "aumento drástico" confirmada para o ponto 17 está implementada e escrita nesta spec. *Ivin manteve a regra proposta em 2026-12-13 (revisão do PR #58).*
- [x] Positivas e negativas são tratadas em separado, com a divisão por estrelas confirmada no ponto 17.
- [x] Dias seguidos em aumento viram um único período.
- [x] Sem aumentos, a lista vem vazia.

Os dois primeiros itens ficam abertos só pela confirmação do cliente: a regra e a divisão por estrelas abaixo estão implementadas, mas são deduzidas.

## Testes

- **Unitário:** séries de exemplo: sem aumento, um pico de um dia, picos em dias seguidos, pico positivo e negativo no mesmo período, período curto demais para a média.
- **Linhas do plano de testes:** T-011.

## Como é construído

- **Abordagem:** uma função pura sobre a contagem diária de avaliações. Proposta para levar ao cliente (deduzida, ainda não confirmada): positivas são 4 e 5 estrelas, negativas são 1 e 2; um dia é de aumento quando tem pelo menos o dobro da média dos 7 dias anteriores e pelo menos 3 avaliações daquele tipo.
- **Risco:** a regra não veio do cliente. Sem resposta dele até o início da tarefa, vale a proposta, com os números numa só constante (`REGRA_DE_AUMENTO`, em `src/metrics/aumentos.ts`), fácil de trocar.

## Onde no código

Área planejada: Métricas (`src/metrics/`).

## Vem de

UC-03, FR-08.

## Resultado da entrega

**Issue #21, 2026-12-11.** Escrito em `src/metrics/aumentos.ts`, com testes em `tests/unit/metricas-aumentos.test.ts`. Não há migração nem tela.

**Ponto 17 (depende do cliente):** vale a proposta acima. Três estrelas não é positiva nem negativa.

**Como o módulo é usado (04-03):**

- `calcularAumentos(banco, usuarioId, estabelecimentoId, periodo, agora?)`: para o *root* ou o convidado; lança `AcessoNegado` para os demais. O período é o de `periodoFixo` ou `periodoPersonalizado`.
- Devolve uma lista em ordem de data, de `{ tipo, de, ate, aMais }`; `tipo` é `positivas` ou `negativas`, `de` e `ate` são dias `AAAA-MM-DD` de São Paulo, os dois incluídos. Sem aumentos, a lista é vazia.

**Regras deduzidas nesta entrega (não vieram do cliente):**

- O dobro e o mínimo incluem o valor exato. Sem nenhuma avaliação nos 7 dias anteriores, 3 no dia já são um aumento.
- Dias sem avaliações contam como zero na média.
- A média usa também os dias anteriores ao período escolhido; só os dias do período aparecem na lista. Um aumento que começou antes do período aparece a partir do primeiro dia dele.
- "Quantas a mais" é o total do trecho menos a média dos 7 dias anteriores ao primeiro dia vezes o número de dias do trecho, arredondado.
- A média cresce com o próprio aumento: um volume que sobe e fica alto deixa de ser listado depois de alguns dias.
- Os dados começam no primeiro dia do recorte "total" (os últimos 90 dias). Os 7 primeiros dias dessa janela não são avaliados, porque não há dias anteriores para a média; assim, um período que cabe neles vem sem aumentos.
- O dia de hoje é avaliado com o que chegou até agora.

## Como testar

1. `npm run test:unit`: `metricas-aumentos.test.ts` passa, com as séries de exemplo (sem aumento, um pico, picos seguidos, positivo e negativo, começo dos dados).
2. Para trocar a regra, mude os valores de `REGRA_DE_AUMENTO` e rode os testes de novo; os que descrevem a regra proposta passam a falhar e são ajustados junto.

Não há tela nesta tarefa; a lista aparece na 04-03.
