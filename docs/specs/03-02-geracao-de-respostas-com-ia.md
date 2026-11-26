# Geração de respostas com IA

**Fase:** 3 · Resposta automática com IA · **Situação:** não iniciada · **Necessita:** 02-04, 03-01

## O que faz

Pega as avaliações pendentes, monta o pedido ao Claude Haiku 5.5 só com o texto, as estrelas e a instrução do tom, e guarda a resposta gerada com o marcador `[nome]`, pronta para publicar. Nome e e-mail do autor nunca saem do sistema.

## O que não faz

- Publicar no Google e trocar `[nome]`: fica em 03-03.
- Controlar o teto de custo: fica em 03-04. Esta tarefa só registra o consumo de cada chamada.
- Tirar dado pessoal escrito pelo autor dentro do texto: ponto 14, decisão de arquitetura ainda não tomada.

## Concluído quando

- [ ] O pedido ao modelo contém só texto da avaliação, estrelas e instrução do tom; um teste prova que não contém nome nem e-mail do autor (FR-06, NFR-06).
- [ ] A resposta é em português, no tom do estabelecimento, e usa `[nome]` onde iria o nome.
- [ ] A saída é conferida antes de ser guardada: não vazia, dentro do tamanho máximo, sem outros marcadores além de `[nome]`. Saída reprovada conta como falha.
- [ ] O texto da avaliação é tratado como dado, não como instrução: uma avaliação que tenta mandar no modelo não muda o formato da resposta.
- [ ] Sem resposta, com demora ou com saída reprovada, a avaliação continua pendente e é tentada de novo com espera crescente, até um limite de tentativas.
- [ ] A mesma avaliação nunca recebe duas respostas geradas.
- [ ] Os tokens e o custo de cada chamada são somados ao uso de IA do mês.
- [ ] Avaliações só com estrelas seguem uma configuração cujo valor depende do cliente (ponto 11).
- [ ] O modelo é `claude-haiku-5-5`, lido de configuração, e a chave da API vem de variável de ambiente.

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

Área planejada: IA (`src/ai/`).

## Vem de

UC-02 (passos 2 e 3), AI-01, FR-04, FR-05, FR-06, NFR-06, D-004, D-005.

## Resultado da entrega

A escrever na entrega.

## Como testar

A escrever na entrega.
