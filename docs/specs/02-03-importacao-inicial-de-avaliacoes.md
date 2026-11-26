# Importação inicial de avaliações

**Fase:** 2 · Conexão com o Google e avaliações · **Situação:** não iniciada · **Necessita:** 02-02

## O que faz

Ao conectar um estabelecimento, traz do Google as avaliações dos últimos 90 dias para as métricas. Elas entram com a situação "antiga" e nunca são respondidas pela IA.

## O que não faz

- Buscar avaliações novas de tempos em tempos: fica em 02-04.
- Avaliações com mais de 90 dias: não são trazidas.

## Concluído quando

- [ ] Ao fim do registro, as avaliações dos últimos 90 dias entram como "antigas", sem atrasar a ida do dono ao Painel.
- [ ] Nenhuma avaliação antiga entra na fila da IA.
- [ ] Para cada avaliação fica registrado se ela já tem resposta do dono no Google.
- [ ] Importar duas vezes não duplica avaliações.
- [ ] Ao terminar, o sistema compara a quantidade importada com a que o Google informa e registra a diferença, se houver.
- [ ] O estabelecimento guarda a hora da última atualização, usada pelo Painel.
- [ ] Uma falha no meio deixa o que já entrou e permite continuar depois, sem duplicar.

## Testes

- **Integração:** importação contra o Google simulado com várias páginas, com avaliações de mais de 90 dias (ignoradas) e com falha no meio.
- **Linhas do plano de testes:** T-013.

## Como é construído

- **Abordagem:** um trabalho em segundo plano disparado pelo registro, que reaproveita a mesma rotina de gravação de 02-04, com a situação "antiga".
- **O que toca que outros usam:** a rotina de gravação de avaliações e a hora da última atualização.
- **Risco:** estabelecimento com muitas avaliações estourar o tempo de uma função da Vercel. Importar em lotes por página.

## Onde no código

Área planejada: Avaliações (`src/reviews/`).

## Vem de

FR-07, FR-10, D-005, `docs/data-model.md` (Dados que já existem).

## Resultado da entrega

A escrever na entrega.

## Como testar

A escrever na entrega.
