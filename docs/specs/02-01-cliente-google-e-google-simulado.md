# Cliente Google e Google simulado

**Fase:** 2 · Conexão com o Google e avaliações · **Situação:** concluída · **Necessita:** 01-01

## O que faz

Cria o único módulo que conversa com a Google Business Profile API e uma versão simulada dele. O simulado permite desenvolver e testar tudo enquanto a aprovação do Google estiver pendente (D-001). Uma variável de ambiente escolhe entre o simulado e o real.

## O que não faz

- A tela de conexão: fica em 02-02.
- A busca agendada: fica em 02-04.
- A publicação das respostas: o módulo oferece a operação, quem a usa é 03-03.

## Concluído quando

- [x] O módulo oferece: montar o endereço de consentimento OAuth, trocar o código por tokens, renovar o token de acesso, listar os perfis (locais) da conta, listar avaliações de um local desde uma data, ler a resposta já existente de uma avaliação e publicar uma resposta.
- [x] Ao converter uma avaliação do Google, o módulo guarda só nome exibido, estrelas, texto, data, id e se já tem resposta do dono. Qualquer e-mail é descartado ali mesmo.
- [x] Erros do Google viram tipos próprios: credencial revogada, limite de uso, indisponível, não encontrado.
- [x] Tokens e segredos nunca aparecem em log, nem em mensagem de erro.
- [x] O simulado reproduz: avaliações novas, paginação, avaliação já respondida pelo dono, credencial revogada, falha temporária e lentidão.

## Testes

- **Unitário:** conversão de avaliação descartando o e-mail; mapeamento de cada erro; redação de tokens nos logs.
- **Integração:** o mesmo conjunto de testes de contrato passa contra o simulado; contra o Google real, roda manualmente quando houver acesso aprovado.
- **Linhas do plano de testes:** T-005, T-009.

## Como é construído

- **Abordagem:** uma interface TypeScript com duas implementações, a real e a simulada. Todos os outros módulos dependem só da interface.
- **O que toca que outros usam:** a interface do Google, usada por 02-02, 02-03, 02-04 e 03-03.
- **Risco:** o simulado divergir da API real. Os testes de contrato são escritos a partir da documentação do Google lida em `docs/research.md` e rodados contra o real assim que T-001 for aprovado.

## Onde no código

Área planejada: Integração Google (`src/google/`).

## Vem de

D-001, D-005, NFR-06.

## Resultado da entrega

**02-01 (issue #10), 2026-12-08.** Os cinco itens concluídos. HTTP com o `fetch` nativo do Node, sem dependência nova (D-012). Entregues, em `src/google/`:

- `cliente.ts`: a interface `ClienteGoogle`, da qual os outros módulos dependem: `enderecoDeConsentimento({ state, redirectUri })` (escopo `business.manage`, `access_type=offline`, `prompt=consent`), `trocarCodigo`, `renovarAcesso`, `listarLocais`, `listarAvaliacoes` (uma página por vez, desde uma data, das mais recentes para as mais antigas), `lerResposta` e `publicarResposta`; e `todasAsAvaliacoesDesde`, que percorre as páginas. O id do local é `accounts/<conta>/locations/<local>`.
- `endpoints.ts`: todos os endereços do Google num só lugar: OAuth 2.0 (`accounts.google.com/o/oauth2/v2/auth` e `oauth2.googleapis.com/token`), contas pela Account Management API v1, locais pela Business Information API v1 (`readMask=name,title`) e avaliações e `updateReply` (PUT em `.../reviews/<id>/reply`) pela API v4.
- `conversao.ts`: a avaliação do Google vira `{ id, nomeExibido, estrelas, texto, data, respondidaPeloDono }`. Nada mais do autor é copiado; e-mail escrito no nome ou no texto vira "[e-mail removido]"; autor anônimo, ou cujo nome era só um e-mail, vira "Anônimo". Avaliação sem nota de ONE a FIVE (campo ausente ou `STAR_RATING_UNSPECIFIED`) é descartada e registrada no log, nunca vira 1 estrela (#44). `data` é a criação; o filtro "desde" usa a última alteração, para uma avaliação editada voltar a contar como nova.
- `erros.ts`: `ErroGoogle` com `tipo` `credencial-revogada` (`invalid_grant`, 401 e 403 com `ACCESS_TOKEN_SCOPE_INSUFFICIENT` ou `ACCESS_TOKEN_EXPIRED`, D-014), `sem-permissao` (os outros 403, que não desconectam), `limite-de-uso` (429 ou `RESOURCE_EXHAUSTED`), `indisponivel` (5xx e falha de rede), `nao-encontrado` (404) e `inesperado` (o resto). `temporario` diz se vale tentar de novo. A mensagem nunca repete o corpo da resposta.
- `redacao.ts`: redação centralizada. `redigir` troca por "[oculto]" os formatos de token e segredo do Google (`ya29.`, `1//`, `GOCSPX-`), `Bearer`, pares como `code=` e `refresh_token=`, e os valores exatos já vistos (tokens em uso e o segredo do cliente). `registrar` é a única saída de log do módulo; campos com nome de token, segredo ou código saem como "[oculto]".
- `http.ts` e `cliente-real.ts`: o cliente real, com `fetch` substituível nos testes.
- `simulado.ts` e `simulado-dados.ts`: o simulado em memória, com um local ("Restaurante Simulado", `accounts/simulada/locations/1`) e três avaliações: uma nova, uma já respondida pelo dono e uma cujo autor mostra o e-mail. `cenario` controla: `adicionarAvaliacao`, `responderComoDono`, `revogar`, `falharProximas(tipo, vezes)`, `atrasar(ms)`, `definirTamanhoDaPagina(n)` e `reiniciar`.
- `escolher.ts`: `clienteGoogle()`, no padrão de `src/auth/escolher.ts`. `MESA10_GOOGLE=simulado` usa o simulado; `MESA10_GOOGLE=real`, ou `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` definidos, o real; sem nada, o simulado fora de produção. O simulado é recusado com `VERCEL_ENV=production`, e com `NODE_ENV=production` só vale se pedido explicitamente (assim o teste de ponta a ponta, que roda o build, poderá usá-lo). Um só simulado por processo.

**Para a #11 (tela de consentimento simulada, não criada aqui):** com o simulado, `enderecoDeConsentimento` devolve `/dev/google/consentimento?state=<state>&redirect_uri=<redirectUri>` (`CONSENTIMENTO_SIMULADO`). A rota deve redirecionar para `<redirect_uri>?code=simulado-codigo&state=<state>` (`CODIGO_SIMULADO`). `trocarCodigo` só aceita esse código e devolve o acesso `simulado-acesso-<n>` e a renovação `simulado-renovacao` (`TOKEN_DE_RENOVACAO_SIMULADO`). `googleSimuladoAtivo()` dá o simulado em uso, ou null com o real.

**Variáveis de ambiente lidas:** `MESA10_GOOGLE` (`simulado` ou `real`; vazio escolhe sozinho), `GOOGLE_CLIENT_ID` (id do cliente OAuth do projeto do Mesa10 no Google Cloud), `GOOGLE_CLIENT_SECRET` (segredo desse cliente; nunca no repositório), `VERCEL_ENV` e `NODE_ENV` (só para recusar o simulado em produção). Só no teste de contrato manual: `GOOGLE_CONTRATO_REAL=1` e `GOOGLE_TESTE_RENOVACAO` (token de renovação de uma conta de teste). Elas entram no `.env.example` na #11.

**Testes:** unitários em `tests/unit/google-conversao.test.ts`, `google-erros.test.ts`, `google-redacao.test.ts` e `google-escolher.test.ts`; integração em `tests/integration/google-contrato.test.ts` (o contrato, contra o simulado sempre e contra o real só manualmente), `google-simulado.test.ts` (os cenários) e `google-real-oauth.test.ts` e `google-real-api.test.ts` (o cliente real com `fetch` substituído, sem rede). Nenhum toca o banco.

**Não verificado:** o cliente contra o Google real, que depende da aprovação do acesso (T-001). Os endereços e formatos vêm da documentação do Google; `docs/research.md` não detalha os endpoints.

## Como testar

1. `npm run test:unit -- tests/unit/google-` e `npm run test:integration -- tests/integration/google-`: todos passam; o contrato contra o real aparece como pulado.
2. Contra o Google real, quando o acesso for aprovado: com `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e `GOOGLE_TESTE_RENOVACAO` no ambiente, rode `GOOGLE_CONTRATO_REAL=1 npm run test:integration -- tests/integration/google-contrato.test.ts`. Os seis testes do "contrato do Google: real" devem passar. Nada é publicado no Google.
