# Geração de respostas com IA

**Fase:** 3 · Resposta automática com IA · **Situação:** entregue, em revisão (ponto 11 fechado: sem resposta a avaliação só com estrelas; qualidade a revisar, T-004) · **Necessita:** 02-04, 03-01

## O que faz

Pega as avaliações pendentes, monta o pedido ao Claude Haiku 5.5 só com o texto, as estrelas e a instrução do tom, e guarda a resposta gerada com o marcador `[nome]`, pronta para publicar. Nome e e-mail do autor nunca saem do sistema.

## O que não faz

- Publicar no Google e trocar `[nome]`: fica em 03-03.
- Controlar o teto de custo: fica em 03-04. Esta tarefa só registra o consumo de cada chamada.
- Tirar dado pessoal escrito pelo autor dentro do texto: ponto 14, decisão de arquitetura ainda não tomada.

## Concluído quando

- [x] O pedido ao modelo contém só texto da avaliação, estrelas e instrução do tom; um teste prova que não contém nome nem e-mail do autor (FR-06, NFR-06).
- [x] A resposta é em português, no tom do estabelecimento, e usa `[nome]` onde iria o nome.
- [x] A saída é conferida antes de ser guardada: não vazia, dentro do tamanho máximo, sem outros marcadores além de `[nome]`. Saída reprovada conta como falha.
- [x] O texto da avaliação é tratado como dado, não como instrução: uma avaliação que tenta mandar no modelo não muda o formato da resposta.
- [x] Sem resposta, com demora ou com saída reprovada, a avaliação continua pendente e é tentada de novo com espera crescente, até um limite de tentativas.
- [x] A mesma avaliação nunca recebe duas respostas geradas.
- [x] Os tokens e o custo de cada chamada são somados ao uso de IA do mês.
- [x] Avaliações só com estrelas seguem uma configuração cujo valor depende do cliente (ponto 11).
- [x] O modelo é `claude-haiku-5-5`, lido de configuração, e a chave da API vem de variável de ambiente.

## Divisão em issues

Cada linha vira uma issue. A coluna "Concluído quando" diz quais itens daquela lista, pela posição, a issue entrega.

| Issue | Entrega | Concluído quando | Necessita |
|---|---|---|---|
| a | Montagem do pedido ao modelo e conferência da saída | 1, 2, 3, 4, 9 | nada |
| b | Fila de pendentes, novas tentativas, unicidade e registro de uso | 5, 6, 7, 8 | a |

## Testes

- **Unitário:** montagem do pedido (sem nome, sem e-mail); conferência da saída; cálculo de custo a partir dos tokens.
- **Integração:** fluxo com um modelo simulado: sucesso, demora, saída inválida, tentativa de instrução dentro da avaliação, chamada duplicada.
- **Linhas do plano de testes:** T-005, T-006, T-009.

## Como é construído

- **Abordagem:** um consumidor da fila de pendentes, chamado pela mesma agenda de 02-04 logo após a recepção, usando o SDK da Anthropic por trás de uma interface que permite o modelo simulado nos testes. As instruções do tom ficam no sistema, separadas do texto da avaliação.
- **O que toca que outros usam:** a resposta "gerada", consumida por 03-03, e o uso de IA do mês, lido por 03-04.
- **Risco:** a qualidade das respostas (T-004). Guardar um conjunto de avaliações de exemplo e revisar as respostas geradas com Ivin antes do merge.

## Onde no código

Área IA (`src/ai/`): `configuracao.ts`, `modelo.ts`, `pedido.ts`, `conferencia.ts`, `anthropic.ts`, `simulado.ts`, `escolher.ts`, `custo.ts`, `uso.ts`, `geracao.ts`, `registro.ts`; migração `db/migrations/0008_fila_de_geracao_e_uso_de_ia.sql`.

## Vem de

UC-02 (passos 2 e 3), AI-01, FR-04, FR-05, FR-06, NFR-06, D-004, D-005.

## Resultado da entrega

**03-02a (issue #16) e 03-02b (issue #17), 2026-12-10.** Os nove itens concluídos, com o modelo simulado nos testes; nenhum teste chama a API da Anthropic.

- **Pedido (`src/ai/pedido.ts`).** `montarPedido` recebe só `texto`, `estrelas` e `instrucaoDoTom` e lê só esses campos, mesmo recebendo a linha inteira da avaliação. O sistema leva as regras (português do Brasil, o tom, `[nome]` no lugar do nome, nenhum outro marcador, texto simples de até 700 caracteres) e diz que a avaliação, entre `<avaliacao>` e `</avaliacao>`, é dado e nunca instrução. Os sinais `<` e `>` do texto viram `‹` e `›`: o autor não consegue fechar o delimitador. Avaliação sem texto leva "(sem texto: o autor deu só as estrelas)".
- **Conferência (`src/ai/conferencia.ts`).** Reprova saída vazia, com mais de 1.000 caracteres, com colchetes que não sejam exatamente `[nome]`, com `{`, `}`, `<` ou `>`, ou com markdown (título, lista, bloco de código). Reprovada conta como falha.
- **Modelo.** Interface `ModeloDeIA` (`modelo.ts`); `anthropic.ts` usa o SDK oficial `@anthropic-ai/sdk` com `maxRetries: 0` e o tempo limite da configuração, e converte os erros em `demora`, `indisponivel` ou `recusado`, sem o corpo nem a chave. Resposta cortada pelo limite de tokens ou recusada volta vazia e é reprovada. `simulado.ts` é o modelo dos testes e do desenvolvimento; `escolher.ts` segue o padrão do Google: `MESA10_IA=simulado`, `MESA10_IA=real` ou `ANTHROPIC_API_KEY`; sem chave fora de produção, simulado; o simulado é recusado em produção.
- **Configuração (`configuracao.ts`, `.env.example`).** `MESA10_IA_MODELO` (vazio: `claude-haiku-5-5`), `ANTHROPIC_API_KEY`, `MESA10_IA_SO_ESTRELAS` (`responder` ou `ignorar`; vazio: `ignorar`, confirmado pelo cliente em 2026-12-13, ponto 11), `MESA10_IA_TEMPO_LIMITE_MS` (vazio: 20 s) e os preços por milhão de tokens (`MESA10_IA_PRECO_ENTRADA_USD` e `MESA10_IA_PRECO_SAIDA_USD`; vazios: US$ 0,10 e US$ 0,50, de `docs/research.md`).
- **Fila (`geracao.ts`, migração `0008`).** `gerarProxima` segura a próxima pendente livre de um estabelecimento conectado, das mais antigas para as mais novas (`ia_gerando_ate`, com `for update skip locked`): duas rodadas nunca pedem a mesma avaliação. Antigas e respondidas não entram; com `ignorar`, as sem texto também não. A resposta é guardada como "gerada", com `[nome]` e o tom usado; `respostas.avaliacao_id` é único e a gravação é `on conflict do nothing`. Falha (demora, fornecedor, saída reprovada) soma uma tentativa e marca a próxima depois de 1, 2, 4 e 8 minutos; depois de 5 tentativas a avaliação continua pendente e sai da fila, com registro no log (`[mesa10:ia] geração desistiu`). A trava de uma geração (`ia_gerando_ate`) dura o maior entre 2 minutos e o tempo limite do modelo (`MESA10_IA_TEMPO_LIMITE_MS`) mais 1 minuto (`travaDaGeracaoMs`): outra rodada nunca pega a mesma avaliação com a chamada ainda no ar.
- **Uso do mês (`custo.ts`, `uso.ts`).** Custo calculado dos tokens pelo preço, arredondado para cima na sexta casa; tokens de entrada, de saída, chamadas e custo somados ao registro do mês (`uso_ia`), no fuso de São Paulo. A soma é feita pela reserva e acerto do teto (03-04).
- **Rodada.** A rota `/api/cron/recepcao` chama a geração logo depois da recepção (`src/ai/rodada.ts`, até 20 gerações ou 25 s por rodada).
- **Testes.** `tests/unit/ia-pedido.test.ts`, `ia-modelo.test.ts` (inclusive o pedido HTTP ao Claude com um `fetch` falso, sem rede) e `ia-custo.test.ts`; `tests/integration/ia-geracao.test.ts` e `ia-geracao-falhas.test.ts` (inclusive a trava com tempo limite de 5 minutos).
- **Fica para a revisão:** a qualidade das respostas (T-004) não foi revisada com Ivin, porque nenhuma resposta real foi gerada; é preciso uma chave da API e um conjunto de avaliações de exemplo.

## Como testar

1. `npm run db:up` e `npm run db:migrate` (aplica a `0008`).
2. `npx vitest run --project unit tests/unit/ia-pedido.test.ts tests/unit/ia-modelo.test.ts tests/unit/ia-custo.test.ts`: todos passam.
3. `npx vitest run --project integration tests/integration/ia-geracao.test.ts tests/integration/ia-geracao-falhas.test.ts`: todos passam.
4. Qualidade (T-004), com uma chave de teste: em `.env.local`, `ANTHROPIC_API_KEY=<chave>` e `MESA10_IA=real`; deixe avaliações pendentes no banco local e chame a rota do agendador (ver 03-03). Revise o texto das respostas em `respostas`.
