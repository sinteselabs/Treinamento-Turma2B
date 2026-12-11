# Convites

**Fase:** 5 · Convites, privacidade e lançamento · **Situação:** em andamento (ver "Pendências") · **Necessita:** 01-04, 02-02

## O que faz

Entrega a tela "Convites". O *root* convida um e-mail para ver as métricas de um estabelecimento; a pessoa recebe um link, entra ou cria a conta com aquele e-mail e passa a ver o Painel como convidada. O *root* acompanha a situação de cada convite.

## O que não faz

- Dar ao convidado qualquer coisa além das métricas (FR-12).
- Convidado convidar outros: só o *root* convida (`docs/requirements.md`, deduzido).
- Remover o acesso de um convidado: não foi pedido; registrado como pergunta ao cliente no ponto 19.

## Concluído quando

- [ ] O *root* envia um convite por e-mail e o vê na lista como "pendente".
- [ ] O link leva a entrar ou criar conta; só a conta com o mesmo e-mail do convite aceita, e o convite vira "aceito".
- [ ] O convidado vê o Painel do estabelecimento e nada mais, nem pelo endereço direto.
- [ ] O convite expira no prazo confirmado no ponto 19 e vira "expirado"; o link expirado explica o que houve.
- [ ] Convidar um e-mail que já tem acesso, ou o próprio e-mail, é recusado com o motivo.
- [ ] Reenviar para um convite pendente não cria dois acessos.
- [ ] O link usa um código que não se adivinha e vale uma vez só.
- [ ] Sem convidados, a tela diz que ainda não há convidados.
- [ ] Só o *root* vê a tela e a rota de envio.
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

- `proxy.ts` manda para "Entrar", sem o código, quem abre `/convites/aceitar` sem sessão. Até a rota ser liberada, o link só funciona para quem já está com a sessão aberta. O teste ponta a ponta desse caminho está como `test.fixme`.
- Os testes de integração e de ponta a ponta estão escritos e ainda não foram executados (Docker fora do ar na máquina).
- Com o Supabase real: incluir `/convites/aceitar` nos endereços de retorno permitidos e testar o recebimento em caixas reais.

## Onde no código

Áreas planejadas: Aplicação web (`app/`), Convites (`src/invites/`), Autenticação (`src/auth/`).

## Vem de

UC-06, FR-11, FR-12, D-005, D-007.

## Resultado da entrega

A escrever na entrega.

## Como testar

A escrever na entrega.
