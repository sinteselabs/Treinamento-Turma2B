# Publicação das respostas no Google

**Fase:** 3 · Resposta automática com IA · **Situação:** não iniciada · **Necessita:** 03-02

## O que faz

Troca `[nome]` pelo primeiro nome do autor, publica a resposta na página do estabelecimento no Google e marca a avaliação como respondida. Fecha a jornada UC-02 de ponta a ponta.

## O que não faz

- Editar ou apagar respostas publicadas: o dono não edita nem apaga (`docs/ai-features.md`).

## Concluído quando

- [ ] `[nome]` vira o primeiro nome do autor só no momento de publicar, nunca antes.
- [ ] Sem nome utilizável, a frase é publicada sem o nome e sem `[nome]` visível, e o texto continua correto.
- [ ] A resposta é publicada e a avaliação passa a "respondida".
- [ ] Antes de publicar, o sistema confere no Google se a avaliação já tem resposta; se tiver, não publica por cima.
- [ ] Falha do Google deixa a resposta guardada e a publicação é tentada de novo, sem publicar duas vezes.
- [ ] Credencial revogada marca o estabelecimento como desconectado, como em 02-04.
- [ ] Só publica para estabelecimentos conectados.

## Testes

- **Unitário:** troca de `[nome]` (nome simples, nome composto, sem nome, nome com emoji ou só iniciais).
- **Integração:** publicação contra o Google simulado: sucesso, falha temporária, avaliação já respondida pelo dono, credencial revogada, publicação repetida.
- **Ponta a ponta:** UC-02 inteiro com Google e modelo simulados: uma avaliação nova vira resposta publicada e conta como respondida.
- **Linhas do plano de testes:** T-006, T-014.

## Onde no código

Áreas planejadas: IA (`src/ai/`), Integração Google (`src/google/`), Avaliações (`src/reviews/`).

## Vem de

UC-02 (passos 4 a 6), AI-01, FR-04, FR-06.

## Resultado da entrega

A escrever na entrega.

## Como testar

A escrever na entrega.
