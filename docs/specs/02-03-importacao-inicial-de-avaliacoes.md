# Importação inicial de avaliações

**Fase:** 2 · Conexão com o Google e avaliações · **Situação:** entregue, em revisão · **Necessita:** 02-02

## O que faz

Ao conectar um estabelecimento, traz do Google as avaliações dos últimos 90 dias para as métricas. Elas entram com a situação "antiga" e nunca são respondidas pela IA.

## O que não faz

- Buscar avaliações novas de tempos em tempos: fica em 02-04.
- Avaliações com mais de 90 dias: não são trazidas.

## Concluído quando

- [x] Ao fim do registro, as avaliações dos últimos 90 dias entram como "antigas", sem atrasar a ida do dono ao Painel.
- [x] Nenhuma avaliação antiga entra na fila da IA.
- [x] Para cada avaliação fica registrado se ela já tem resposta do dono no Google.
- [x] Importar duas vezes não duplica avaliações.
- [x] Ao terminar, o sistema compara a quantidade importada com a que o Google informa e registra a diferença, se houver.
- [x] O estabelecimento guarda a hora da última atualização, usada pelo Painel.
- [x] Uma falha no meio deixa o que já entrou e permite continuar depois, sem duplicar.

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

**02-03 (issue #13), 2026-12-08.** Os sete itens concluídos. Entregues:

- `db/migrations/0005_importacao_de_avaliacoes.sql`: `avaliacoes.respondida_pelo_dono`; em `estabelecimentos`, `ultima_atualizacao`, `importacao_concluida_em` e `importacao_diferenca`.
- `src/reviews/gravacao.ts`: a rotina de gravação que a 02-04 reaproveita. Grava uma página num único comando; a repetição não duplica (a marca de resposta do dono só passa de falso a verdadeiro). Tem o limite de 90 dias e a situação de uma avaliação nova da 02-04.
- `src/reviews/importacao.ts`: renova o acesso com a credencial guardada e percorre as páginas do Google desde 90 dias atrás, gravando cada página como "antiga". Uma avaliação criada há mais de 90 dias e editada há pouco vem na lista do Google, mas não é guardada. Ao terminar, grava a hora da última atualização e a conclusão. Credencial revogada marca o estabelecimento como desconectado.
- A diferença é entre o que o Google listou no período e o que ficou guardado (por exemplo, avaliação sem nota, descartada pela #44). Fica em `importacao_diferenca` e no log, sem dado pessoal.
- Uma falha no meio deixa as páginas já gravadas e não marca a conclusão; importar de novo continua sem duplicar. A recepção periódica (02-04) retoma as importações não concluídas.
- Revisão do #46 (#47): a próxima página, a diferença e o começo da importação ficam em `estabelecimentos` (migração 0007), e importar de novo continua da página onde parou, não da primeira. O corte de 90 dias é contado da hora de cada chamada, para uma importação retomada semanas depois não guardar o que já passou do limite (D-005). Uma página recusada pelo Google (por exemplo, vencida) faz a próxima chamada recomeçar do início. Ao terminar, a última atualização é o começo da importação: a recepção lê o que chegou durante ela. O que foi criado depois do começo já entra como nova (pendente ou respondida).
- A importação logo depois do registro pega a mesma trava da recepção (`src/reviews/trava.ts`) e lê até 20 páginas; se uma rodada já está lendo o estabelecimento, deixa com ela. Assim as duas não leem as mesmas páginas nem somam a diferença em dobro.
- A diferença só conta avaliações criadas no período: os clientes do Google contam em `listadas` só as criadas desde a data, e uma avaliação antiga, sem nota e editada há pouco não vira falso alarme.
- O registro chama a importação com `after` do Next (`app/estabelecimentos/novo/acoes.ts`): o dono vai ao Painel sem esperar. Também na reconexão, se a importação não tinha terminado.
- O contrato do Google ganhou `PaginaDeAvaliacoes.listadas` (quantas o Google listou antes da conversão), no real e no simulado.
- Testes: `tests/integration/avaliacoes-importacao.test.ts` (várias páginas, mais de 90 dias, resposta do dono, duas importações, falha no meio e continuação, limite de páginas e retomada, página recusada, criada depois do começo, diferença, credencial revogada, sem credencial) e uma checagem no teste de ponta a ponta do registro (`tests/e2e/registro-estabelecimento.spec.ts`): as 3 avaliações do Google simulado entram como antigas.

Limites: o Google não informa quantas avaliações há em 90 dias, só o total de sempre; por isso a comparação usa o que ele listou no período. Um estabelecimento com muitas avaliações pode estourar o tempo de uma função da Vercel; nesse caso a importação para no meio e a 02-04 continua da página onde parou, até 10 páginas por rodada (#47). Até terminar, as avaliações criadas antes do começo da importação continuam entrando como antigas.

## Como testar

1. `npm run db:up` e `npm run db:migrate`.
2. `npx vitest run --project integration tests/integration/avaliacoes-importacao.test.ts`: 6 testes passam.
3. `npx playwright test tests/e2e/registro-estabelecimento.spec.ts`: o teste UC-01 confere as avaliações antigas.
4. Manual: `npm run dev`, registrar o estabelecimento simulado e consultar `select situacao, respondida_pelo_dono from avaliacoes;`: três linhas "antiga", uma respondida pelo dono.
