# Convites

**Fase:** 5 · Convites, privacidade e lançamento · **Situação:** entregue, em revisão (validade provisória até o ponto 19) · **Necessita:** 01-04, 02-02

## O que faz

Entrega a tela "Convites". O *root* convida um e-mail para ver as métricas de um estabelecimento; a pessoa recebe um link, entra ou cria a conta com aquele e-mail e passa a ver o Painel como convidada. O *root* acompanha a situação de cada convite.

## O que não faz

- Dar ao convidado qualquer coisa além das métricas (FR-12).
- Convidado convidar outros: só o *root* convida (`docs/requirements.md`, deduzido).
- Remover o acesso de um convidado: não foi pedido; registrado como pergunta ao cliente no ponto 19.

## Concluído quando

- [x] O *root* envia um convite por e-mail e o vê na lista como "pendente".
- [x] O link leva a entrar ou criar conta; só a conta com o mesmo e-mail do convite aceita, e o convite vira "aceito".
- [x] O convidado vê o Painel do estabelecimento e nada mais, nem pelo endereço direto. (Nada mais deste estabelecimento; o menu ainda mostra "Registrar estabelecimento", ver "Pendências".)
- [x] O convite expira no prazo confirmado no ponto 19 e vira "expirado"; o link expirado explica o que houve. (Com o prazo deduzido de 7 dias: o ponto 19 ainda não foi confirmado.)
- [x] Convidar um e-mail que já tem acesso, ou o próprio e-mail, é recusado com o motivo.
- [x] Reenviar para um convite pendente não cria dois acessos.
- [x] O link usa um código que não se adivinha e vale uma vez só.
- [x] Sem convidados, a tela diz que ainda não há convidados.
- [x] Só o *root* vê a tela e a rota de envio.
- [x] Os casos de falha acima passam a constar em UC-06 em `docs/use-cases.md`.

## Testes

- **Unitário:** geração e validação do código do convite; expiração.
- **Integração:** enviar, aceitar, aceitar com outro e-mail, aceitar expirado, convidado tentando enviar convite.
- **Ponta a ponta:** UC-06: o *root* convida, o convidado aceita e vê o Painel sem o menu "Tom da IA".
- **Linhas do plano de testes:** T-012.

## Como é construído

- **Abordagem:** o envio de e-mail usa o mesmo serviço decidido em D-007.
- **Risco:** e-mail de convite cair no spam. Testar com caixas reais antes da entrega.
- **Validade (ponto 19, deduzido):** 7 dias contados do último envio, na constante `VALIDADE_DO_CONVITE_DIAS` (`src/invites/regras.ts`). Reenviar renova `convites.criado_em`. A remoção de convidado não foi construída.
- **Código do link:** é o `convites.id`, um UUID v4 aleatório. A tabela já existia (migração 0002), então não há migração nova. O código sozinho não dá acesso: é preciso a sessão do e-mail convidado.
- **E-mail:** o serviço de D-007 só envia link de entrada, então o convite é um link de entrada que volta a `/convites/aceitar`. O texto do e-mail é o da entrada, sem falar em convite. Se a entrada do link não valer (vencida ou aberta em outro navegador), a tela do convite envia outro.

## Pendências

- Ponto 19 (cliente): confirmar a validade (usados 7 dias) e se haverá remoção de convidado.
- O convidado vê no menu "Registrar estabelecimento", que cria um estabelecimento dele e não mostra nada do que o convidou. É o previsto hoje em `src/ui/menu.ts`; escondê-lo muda a estrutura das telas, fora desta tarefa.
- O e-mail do convite é o de entrada, sem falar em convite.
- Com o Supabase real: incluir `/convites/aceitar` nos endereços de retorno permitidos e testar o recebimento em caixas reais. Como o pedido de entrada parte do servidor na sessão do *root*, espera-se que o primeiro clique não abra a sessão e a tela envie um segundo link; não verificado.

## Onde no código

Áreas planejadas: Aplicação web (`app/`), Convites (`src/invites/`), Autenticação (`src/auth/`).

## Vem de

UC-06, FR-11, FR-12, D-005, D-007.

## Resultado da entrega

**05-01 (issue #23), 2026-12-11.** Os itens acima concluídos, com a validade deduzida de 7 dias.

- `src/invites/`: `regras.ts` (código, validade e próximo passo), `convites.ts` (enviar e listar, só *root* por `exigirAcesso`) e `aceite.ts` (abrir o link, pedir a entrada e aceitar).
- Tela `/convites` (`app/convites/`): formulário, lista com "pendente", "aceito" ou "expirado", "Reenviar" e o aviso de lista vazia. Quem não é *root* vê "Acesso negado".
- `/convites/aceitar` (rota) e `/convites/aceitar/situacao` (tela que explica e pede a entrada).
- `proxy.ts`: só o aceite do convite abre sem sessão; `/convites` continua protegida.
- Sem migração nova: a tabela `convites` já existia.
- Testes: `tests/unit/convites.test.ts`, `tests/integration/convites.test.ts` e `tests/e2e/convites.spec.ts` (UC-06, próprio e-mail recusado e aceite por quem ainda não tem conta). A expiração é coberta por unitário e integração, não pelo ponta a ponta.
- O Painel ainda é o provisório de 01-04: as métricas na tela vêm na 04-03.

## Como testar

1. `npm run db:up` e `npm run db:migrate`.
2. `npx vitest run --project integration tests/integration/convites.test.ts`: 7 testes passam.
3. `npx playwright test tests/e2e/convites.spec.ts`: 3 testes passam.
4. Manual: `npm run dev`, entrar como dono de um estabelecimento, abrir "Convites" e convidar outro e-mail: aparece como "pendente". Numa janela anônima, abrir `/dev/caixa-de-entrada` e tocar no link do convite; informar o nome, se pedido, e "Aceitar convite": chega ao Painel, sem "Tom da IA" nem "Convites". Na janela do dono, recarregar: "aceito".
