# Cálculo das métricas

**Fase:** 4 · Painel de métricas · **Situação:** entregue (ponto 18 fechado: Ivin manteve o comportamento atual em 2026-12-13 (revisão do PR #58)) · **Necessita:** 01-02, 02-03

## O que faz

Calcula, para um estabelecimento e um período, as métricas do painel: total de comentários, quantidade de comentários por estrela, comentários respondidos, média por dia e média por mês. Aceita os recortes fixos e o personalizado, e recusa o que passa de 90 dias.

## O que não faz

- Os períodos de aumento drástico: ficam em 04-02.
- A tela: fica em 04-03.
- Guardar métricas: são calculadas na hora (`docs/data-model.md`).

## Concluído quando

- [x] Os recortes "este mês", "mês passado", "dois meses atrás" e "total" (os últimos 90 dias) dão as datas certas no fuso de São Paulo.
- [x] Um recorte personalizado com mais de 90 dias, ou com data inicial depois da final, é recusado com o motivo.
- [x] Sem avaliações no período, todas as métricas são zero, sem erro de divisão.
- [x] As avaliações antigas (importadas) entram nas métricas.
- [x] "Respondidos" segue a regra confirmada para o ponto 18. *Ivin manteve o comportamento atual em 2026-12-13 (revisão do PR #58): conta resposta publicada pela IA ou pelo dono.*
- [x] O cálculo de um estabelecimento nunca lê dados de outro, e passa pela função de autorização de 01-02.
- [x] O cálculo de 90 dias responde a tempo de a tela caber em 3 segundos em 4G (NFR-04), com índices na tabela de avaliações.

## Testes

- **Unitário:** cada recorte fixo em datas de borda (virada de mês, fevereiro, fuso); validação do recorte personalizado; médias com zero avaliações.
- **Integração:** métricas calculadas sobre uma carga conhecida batem com os valores esperados.
- **Linhas do plano de testes:** T-010.

## Onde no código

Área planejada: Métricas (`src/metrics/`).

## Vem de

UC-03, FR-07, FR-09, FR-10.

## Resultado da entrega

**Issue #20, 2026-12-11.** Cálculo escrito em `src/metrics/`, com o índice na migração `0010_indices_de_metricas.sql`. Os três primeiros itens estão conferidos por teste unitário; as avaliações antigas, o isolamento entre estabelecimentos e o tempo de resposta, por teste de integração.

**Verificado em 2026-12-11, com PostgreSQL local:** a migração `0010` aplica e `npm run test:integration` passa (196 passam, 6 pulados, os do Google real), incluindo `metricas.test.ts` e `metricas-desempenho.test.ts` (90 dias sobre 20.000 avaliações em menos de meio segundo). O tempo da tela em 4G (T-008) ainda não foi medido; o item do NFR-04 está marcado pelo tempo do cálculo e pelo índice.

**Item do ponto 18 (fechado em 2026-12-13, por Ivin):** vale o padrão deduzido de que "respondida" é a avaliação com resposta publicada, de quem quer que seja: da IA ou do dono. Resposta gerada e ainda não publicada, ou com falha, não conta.

**Como o módulo é usado (04-02 e 04-03):**

- `periodoFixo(recorte, agora?)`, com os recortes `este-mes`, `mes-passado`, `dois-meses-atras` e `total` (`ehRecorte` confere o texto vindo do endereço).
- `periodoPersonalizado(de, ate)`, com datas `AAAA-MM-DD`: devolve o período ou o motivo da recusa e a mensagem para a tela.
- `calcularMetricas(banco, usuarioId, estabelecimentoId, periodo)`: para o *root* ou o convidado; lança `AcessoNegado` para os demais.

**Regras deduzidas nesta entrega (não vieram do cliente):**

- Os dois dias das pontas entram no período. "Total" são hoje e os 89 dias anteriores; "este mês" vai do dia 1 até hoje.
- Os recortes de mês são meses do calendário inteiros, mesmo quando o começo de "dois meses atrás" passa um pouco dos 90 dias; o que a retenção (05-02) já tiver apagado não aparece.
- Média por dia: total dividido pelos dias do período. Média por mês: total dividido pelos meses cobertos, cada mês valendo a fração dos seus dias no período (um mês fechado vale 1; em "este mês", é a projeção para o mês inteiro). As médias não são arredondadas.
- Data que não existe é recusada. Data final no futuro é aceita, e os dias futuros entram no divisor das médias.

## Como testar

1. `npm run db:up` (com o Docker rodando) e `npm run db:migrate`: a migração `0010_indices_de_metricas.sql` é aplicada.
2. `npm run test:unit`: recortes, recusas e médias passam.
3. `npm run test:integration`: `metricas.test.ts` confere a carga conhecida, o convidado e a recusa de quem não tem acesso; `metricas-desempenho.test.ts` calcula 90 dias sobre 20.000 avaliações em menos de meio segundo.

Não há tela nesta tarefa; ela chega na 04-03.
