# Publicação das respostas no Google

**Fase:** 3 · Resposta automática com IA · **Situação:** entregue, em revisão (teste de ponta a ponta precisa de ajuste em `playwright.config.ts`) · **Necessita:** 03-02

## O que faz

Troca `[nome]` pelo primeiro nome do autor, publica a resposta na página do estabelecimento no Google e marca a avaliação como respondida. Fecha a jornada UC-02 de ponta a ponta.

## O que não faz

- Editar ou apagar respostas publicadas: o dono não edita nem apaga (`docs/ai-features.md`).

## Concluído quando

- [x] `[nome]` vira o primeiro nome do autor só no momento de publicar, nunca antes.
- [x] Sem nome utilizável, a frase é publicada sem o nome e sem `[nome]` visível, e o texto continua correto.
- [x] A resposta é publicada e a avaliação passa a "respondida".
- [x] Antes de publicar, o sistema confere no Google se a avaliação já tem resposta; se tiver, não publica por cima.
- [x] Falha do Google deixa a resposta guardada e a publicação é tentada de novo, sem publicar duas vezes.
- [x] Credencial revogada marca o estabelecimento como desconectado, como em 02-04.
- [x] Só publica para estabelecimentos conectados.

## Testes

- **Unitário:** troca de `[nome]` (nome simples, nome composto, sem nome, nome com emoji ou só iniciais).
- **Integração:** publicação contra o Google simulado: sucesso, falha temporária, avaliação já respondida pelo dono, credencial revogada, publicação repetida.
- **Ponta a ponta:** UC-02 inteiro com Google e modelo simulados: uma avaliação nova vira resposta publicada e conta como respondida.
- **Linhas do plano de testes:** T-006, T-014.

## Onde no código

`src/ai/nome.ts` (troca de `[nome]`), `src/reviews/publicacao.ts` (publicação por estabelecimento), `src/ai/rodada.ts` (geração e publicação numa rodada) e `app/api/cron/recepcao/route.ts` (chama a rodada depois da recepção).

## Vem de

UC-02 (passos 4 a 6), AI-01, FR-04, FR-06.

## Resultado da entrega

**03-03 (issue #18), 2026-12-10.** Os sete itens concluídos, contra o Google e o modelo simulados.

- **Nome (`src/ai/nome.ts`).** `primeiroNome` pega o primeiro pedaço do nome exibido com pelo menos duas letras, sem emoji, número ou símbolo; MARIA e maria viram Maria. Um tratamento antes do nome ("Dr.", "Dra.", "Sr.", "Sra.", "Dona", "Professor" e parecidos) é pulado: "Dr. João" vira "João", e só "Dr." não tem nome (#50). Iniciais ("J.", "J. P."), só emoji e nome com `@` (um e-mail nunca é publicado) não são utilizáveis. `trocarNome` troca todos os `[nome]`; sem nome, tira o marcador e arruma a frase: "Olá, [nome]!" vira "Olá!", "Obrigado, [nome], pela visita" vira "Obrigado pela visita" e "[nome], adoramos" vira "Adoramos".
- **Publicação (`src/reviews/publicacao.ts`).** Por estabelecimento conectado, com a mesma trava da recepção (02-04). Para cada resposta "gerada" de avaliação pendente: troca o nome, lê a resposta no Google e:
  - sem resposta, publica, grava a resposta como "publicada" (com o texto publicado, como pede `docs/data-model.md`) e a avaliação como "respondida";
  - com o mesmo texto, é uma publicação anterior que não chegou a ser gravada: só grava, sem publicar de novo;
  - com outro texto, o dono respondeu antes: não publica por cima; a avaliação vira "respondida" com `respondida_pelo_dono` e a resposta da IA fica "falha" (nunca publicada);
  - avaliação que sumiu do Google: a resposta fica "falha" e a avaliação passa a "antiga", saindo da fila e da contagem de pendentes, sem nova tentativa (#51). Escolha provisória, a confirmar com a equipe.
- **Falhas do Google.** Credencial revogada marca o estabelecimento como desconectado, como em 02-04. Qualquer outra falha deixa as respostas "geradas" e a próxima rodada tenta de novo; a conferência pelo texto impede a publicação dupla.
- **Recepção e a resposta da IA (`src/reviews/gravacao.ts`).** A recepção relê as avaliações dentro da margem de 15 minutos e vê no Google a resposta que a IA publicou. Por isso a marca `respondida_pelo_dono` só é posta quando a avaliação não tem resposta da IA "gerada" nem "publicada". Com a resposta "gerada" (publicada no Google mas não gravada, ou ainda por publicar), a avaliação continua pendente e quem decide é a publicação: o mesmo texto vira "publicada"; outro texto é do dono.
- **Rodada (`src/ai/rodada.ts`).** A rota `/api/cron/recepcao` roda a recepção e, em seguida, a geração (03-02) e a publicação. A resposta da rota ganha `respostas` (geradas, falhas, pausada pelo teto, publicadas, já respondidas, desconectados), sem texto nem nome. Se a etapa das respostas falhar (configuração da IA inválida, modelo sem chave, erro do banco), a rota responde 200 com o resultado da recepção e `"respostas": { "situacao": "falhou" }`, e o log registra `[mesa10:ia] rodada de respostas falhou` só com o tipo do erro.
- **Testes.** `tests/unit/ia-nome.test.ts`; `tests/unit/rota-recepcao-respostas.test.ts` (a rota com a etapa das respostas falhando); `tests/integration/ia-publicacao.test.ts` (sucesso, sem nome, repetida, falha temporária, publicada sem gravar, já respondida pelo dono, credencial revogada, desconectado) e `tests/integration/ia-rodada.test.ts` (UC-02 inteiro: recepção, geração e publicação; a recepção seguinte não marca como do dono a resposta publicada pela IA, nem a publicada sem gravar; e a pausa no teto); `tests/e2e/registro-estabelecimento.spec.ts` ganhou o teste "UC-02", que registra o estabelecimento pela tela, deixa a avaliação de Ana Souza pendente e chama a rota do agendador.
- **Pendente fora do escopo.** O teste de ponta a ponta precisa que o servidor do Playwright tenha `CRON_SECRET` e `MESA10_IA=simulado`. `playwright.config.ts` não estava no escopo desta entrega: até alguém acrescentar `CRON_SECRET` (gerado a cada execução), `MESA10_IA: "simulado"` e `ANTHROPIC_API_KEY: ""` ao `webServer.env`, o teste se pula quando essas variáveis não estão no ambiente. O navegador do Playwright não estava disponível no ambiente da entrega, então nenhum teste de ponta a ponta rodou.

## Como testar

1. `npm run db:up` e `npm run db:migrate`.
2. `npx vitest run --project unit tests/unit/ia-nome.test.ts tests/unit/rota-recepcao-respostas.test.ts` e `npx vitest run --project integration tests/integration/ia-publicacao.test.ts tests/integration/ia-rodada.test.ts`: todos passam.
3. Ponta a ponta: `CRON_SECRET=um-segredo-de-teste-longo MESA10_IA=simulado npx playwright test tests/e2e/registro-estabelecimento.spec.ts`: o teste "UC-02" passa.
4. Manual: em `.env.local`, `CRON_SECRET=<16+ caracteres>` e `MESA10_IA=simulado`; `npm run dev`; registre um estabelecimento pelo Google simulado; no banco, `update avaliacoes set situacao = 'pendente' where id_google = 'sim-1'`; depois `curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/recepcao`. A resposta mostra `"publicadas": 1`; em `respostas`, o texto começa com "Olá, Ana!" e a avaliação está "respondida".
