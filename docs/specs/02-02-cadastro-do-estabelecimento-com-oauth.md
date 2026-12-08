# Cadastro do estabelecimento com OAuth

**Fase:** 2 · Conexão com o Google e avaliações · **Situação:** concluída (issues #11 e #12, 2026-12-08) · **Necessita:** 01-03, 01-04, 02-01

## O que faz

Entrega a tela "Registrar estabelecimento". O dono clica em "Conectar com o Google", autoriza o Mesa10 no Google, escolhe qual perfil registrar, e o sistema cria o estabelecimento, guarda a credencial cifrada e torna o dono *root* dele, tudo de uma vez ou nada. A mesma tela reconecta um estabelecimento marcado como desconectado.

## O que não faz

- Importar as avaliações existentes: fica em 02-03, disparada ao fim do registro.
- Escolher o tom: o estabelecimento nasce com o tom padrão; a escolha fica em 03-01.

## Concluído quando

- [x] O dono autoriza no Google, vê os perfis da conta e registra um deles; ao fim vai ao Painel do estabelecimento.
- [x] O mesmo dono registra mais de um estabelecimento (FR-02).
- [x] Sem autorização válida, nada é registrado e a tela diz que o acesso ao Google falhou (FR-03).
- [x] Conta sem perfil no Google Business Profile: nada é registrado e a tela explica que o perfil é obrigatório.
- [x] Perfil já registrado por outra conta: recusa e avisa.
- [x] Enviar duas vezes cria um só estabelecimento.
- [x] Queda no meio do processo não deixa registro pela metade.
- [x] O parâmetro `state` do OAuth é verificado, e um retorno sem ele ou com ele trocado é recusado.
- [x] Um estabelecimento desconectado é reconectado pela mesma tela, trocando a credencial antiga pela nova.
- [x] A credencial não aparece em tela, log, endereço ou resposta.
- [x] `docs/wireframes.md` passa a descrever o botão "Conectar com o Google" no lugar do campo de credencial.

## Divisão em issues

Cada linha vira uma issue. A coluna "Concluído quando" diz quais itens daquela lista, pela posição, a issue entrega.

| Issue | Entrega | Concluído quando | Necessita |
|---|---|---|---|
| a | Fluxo OAuth e registro do estabelecimento, com os casos de falha | 1, 2, 3, 4, 5, 6, 7, 8, 10, 11 | nada |
| b | Reconexão de estabelecimento desconectado | 9 | a |

## Testes

- **Unitário:** verificação do `state`; escolha entre criar e reconectar.
- **Integração:** fluxo OAuth completo contra o Google simulado, incluindo credencial recusada, conta sem perfil, perfil duplicado e envio duplo.
- **Ponta a ponta:** UC-01 inteiro com o Google simulado.
- **Linhas do plano de testes:** T-001, T-005, T-012.

## Como é construído

- **Abordagem:** rota que inicia o OAuth com `state` ligado à sessão, rota de retorno que troca o código e lista os perfis, e uma transação que grava estabelecimento, credencial e acesso *root* juntos.
- **O que toca que outros usam:** a situação conectado/desconectado do estabelecimento, lida por 02-04 e 03-03.
- **Transferir o *root*** (ajuste de 2026-12-04, #34): se alguma rota passar o *root* a outra pessoa, ela rebaixa o *root* atual primeiro e promove o novo depois, na mesma transação. O inverso viola o índice `acessos_um_root` na hora; o gatilho `acessos_root_obrigatorio` só confere no fim da transação.
- **Risco:** a aprovação do Google e a verificação da tela de consentimento (T-001) podem atrasar o uso real. Ivin abre o pedido no início da fase 1; esta tarefa não espera por ele, usa o simulado.

## Onde no código

Áreas planejadas: Aplicação web (`app/`), Integração Google (`src/google/`), Estabelecimentos (`src/establishments/`).

## Vem de

UC-01, FR-01, FR-02, FR-03, D-001, D-005.

## Resultado da entrega

**02-02a (issue #11), 2026-12-08.** Itens 1 a 8, 10 e 11. Migração `0004` com a conexão com o Google pendente (D-013): hash do `state`, tokens cifrados, 10 minutos, uso único. Em `src/establishments/`: `state.ts`, `conexao.ts` (iniciar, concluir o retorno, listar os perfis), `registro.ts` (estabelecimento, credencial e *root* numa transação, com envio duplo e corrida tratados), `escolha.ts` e `mensagens.ts`. Telas e rotas: `/estabelecimentos/novo`, `/google/retorno` e `/dev/google/consentimento` (só com o Google simulado). O fluxo está descrito em `docs/architecture.md`.

**02-02b (issue #12), 2026-12-08.** Item 9. Sem migração nem dependência nova.

- `src/establishments/reconexao.ts`: o estabelecimento pedido (só para o *root*, por `exigirAcesso`), os desconectados do usuário e a troca da credencial, que corre dentro da transação do registro: `guardarCredencial` (atualiza `atualizada_em`) e situação `conectado`, ou nada.
- `escolherAcao` recebe o estabelecimento pedido: outro perfil é recusado ("perfil-diferente"); o perfil certo, desconectado, reconecta; já conectado (envio duplo) vai ao mesmo estabelecimento. Pelo fluxo comum, escolher o perfil de um estabelecimento próprio desconectado também reconecta.
- Tela: `/estabelecimentos/novo` lista "Desconectados do Google" com o link "Reconectar <nome>", que abre `?reconectar=<id>`. O id viaja no cookie `mesa10_reconectar` durante a ida ao Google. Convidado vê "Acesso negado"; a ação também recusa ("reconexao-negada").
- Correções da revisão da #11: um retorno sem `state` ou com ele trocado não apaga mais o cookie da conexão (só a conexão usada ou vencida o apaga); conexão sem token de renovação responde "o acesso ao Google falhou" em vez de erro 500.
- Testes: unitários em `tests/unit/estabelecimentos-oauth.test.ts`; integração em `tests/integration/estabelecimentos-reconexao.test.ts` (sucesso, perfil diferente, convidado, Google recusando, envio duplo em série e ao mesmo tempo, queda no meio) e `estabelecimentos-registro.test.ts` (sem token de renovação); ponta a ponta no teste `#12` de `tests/e2e/registro-estabelecimento.spec.ts`.
- Onde o desconectado aparece fora desta tela (Painel, aviso ao *root* da 02-04) ainda não existe: quem fizer essas telas aponta para `/estabelecimentos/novo?reconectar=<id>`.

## Como testar

Automático: `npm test` (com o PostgreSQL local no ar). Os arquivos desta spec são `tests/unit/estabelecimentos-oauth.test.ts`, `tests/integration/estabelecimentos-*.test.ts` e `tests/e2e/registro-estabelecimento.spec.ts`.

À mão, com o Google simulado (`MESA10_GOOGLE=simulado` e uma `MESA10_CHAVE_CREDENCIAL` no `.env.local`, `npm run db:migrate`, `npm run db:seed` e `npm run dev`):

1. Crie uma conta em `/entrar?modo=criar` e abra o link em `/dev/caixa-de-entrada`. Em "Registrar estabelecimento", clique em "Conectar com o Google", depois "Permitir". Deve aparecer "Restaurante Simulado" marcado; "Registrar estabelecimento" leva a `/painel?estabelecimento=<id>`.
2. Repita e clique em "Negar": a tela diz "O acesso ao Google falhou" e nada é registrado.
3. Abra `/google/retorno?code=x&state=trocado`: a tela diz que não foi possível confirmar a autorização.
4. Reconexão: no banco local, `update estabelecimentos set situacao = 'desconectado'`. Em `/estabelecimentos/novo` aparece "Desconectados do Google" com "Reconectar Restaurante Simulado". Clique, depois "Conectar com o Google", "Permitir" e "Reconectar": vai ao Painel, a situação volta a `conectado` e `credenciais_google.atualizada_em` muda. Em nenhum momento um token aparece na tela ou no endereço.
5. Com outra conta, abra `/estabelecimentos/novo?reconectar=<id>` do item 4: deve aparecer "Acesso negado".
