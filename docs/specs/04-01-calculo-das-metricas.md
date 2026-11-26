# Cálculo das métricas

**Fase:** 4 · Painel de métricas · **Situação:** não iniciada · **Necessita:** 01-02, 02-03

## O que faz

Calcula, para um estabelecimento e um período, as métricas do painel: total de comentários, quantidade de comentários por estrela, comentários respondidos, média por dia e média por mês. Aceita os recortes fixos e o personalizado, e recusa o que passa de 90 dias.

## O que não faz

- Os períodos de aumento drástico: ficam em 04-02.
- A tela: fica em 04-03.
- Guardar métricas: são calculadas na hora (`docs/data-model.md`).

## Concluído quando

- [ ] Os recortes "este mês", "mês passado", "dois meses atrás" e "total" (os últimos 90 dias) dão as datas certas no fuso de São Paulo.
- [ ] Um recorte personalizado com mais de 90 dias, ou com data inicial depois da final, é recusado com o motivo.
- [ ] Sem avaliações no período, todas as métricas são zero, sem erro de divisão.
- [ ] As avaliações antigas (importadas) entram nas métricas.
- [ ] "Respondidos" segue a regra confirmada para o ponto 18.
- [ ] O cálculo de um estabelecimento nunca lê dados de outro, e passa pela função de autorização de 01-02.
- [ ] O cálculo de 90 dias responde a tempo de a tela caber em 3 segundos em 4G (NFR-04), com índices na tabela de avaliações.

## Testes

- **Unitário:** cada recorte fixo em datas de borda (virada de mês, fevereiro, fuso); validação do recorte personalizado; médias com zero avaliações.
- **Integração:** métricas calculadas sobre uma carga conhecida batem com os valores esperados.
- **Linhas do plano de testes:** T-010.

## Onde no código

Área planejada: Métricas (`src/metrics/`).

## Vem de

UC-03, FR-07, FR-09, FR-10.

## Resultado da entrega

A escrever na entrega.

## Como testar

A escrever na entrega.
