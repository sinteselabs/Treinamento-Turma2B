# Autenticação de usuários

**Fase:** 1 · Fundação · **Situação:** entregue, em revisão no PR #39 · **Necessita:** 01-02, 01-03

## O que faz

Entrega a tela "Entrar e criar conta" e a sessão do usuário. Uma pessoa cria a conta com nome e e-mail, entra, sai, e só vê as telas internas com sessão válida. Depois de criar a conta, vai a "Registrar estabelecimento"; quem já tem estabelecimento vai ao Painel.

## O que não faz

- Excluir a conta: fica em 05-02.
- Aceitar convite: fica em 05-01, que reaproveita esta entrada.

## Concluído quando

- [x] Uma pessoa cria a conta com nome e e-mail e entra pelo link de entrada enviado por e-mail (D-007).
- [x] Um e-mail que já tem conta não cria outra: a tela avisa e leva a entrar.
- [x] Campo vazio ou e-mail inválido mostra o motivo ao lado do campo e mantém o que foi digitado.
- [x] Enquanto envia, o botão fica desativado e mostra que está enviando.
- [x] Toda rota interna sem sessão leva a "Entrar".
- [x] Sair encerra a sessão.
- [x] Nenhum log contém o e-mail completo do usuário.

## Testes

- **Unitário:** validação dos campos de nome e e-mail.
- **Integração:** criar conta, entrar com e-mail já existente, sessão expirada.
- **Ponta a ponta:** criar conta e chegar a "Registrar estabelecimento"; entrar com conta existente e chegar ao Painel.
- **Linhas do plano de testes:** T-012.

## Como é construído

- **Abordagem:** Supabase Auth com link de entrada por e-mail, sem senha (D-007). O nome fica no registro do usuário do sistema, não só nos metadados do Supabase Auth.
- **O que toca que outros usam:** a sessão e a função "usuário atual", usadas por todas as rotas internas e por 05-01.
- **Risco:** o envio de e-mail embutido do Supabase tem limite baixo de mensagens por hora; para produção pode ser preciso um serviço de envio próprio, com custo (ver D-007).

## Onde no código

Áreas planejadas: Aplicação web (`app/`), Autenticação (`src/auth/`).

## Vem de

UC-01 (passo 1), FR-01, D-005, D-007.

## Resultado da entrega

**01-04 (issue #9), 2026-12-07.** Os sete itens concluídos. Entregues:

- Tela "Entrar e criar conta" em `/entrar` (`?modo=criar` para criar conta), com abas Entrar e Criar conta. Não há senha: a pessoa recebe um link de entrada por e-mail (D-007). Depois de pedir, a tela mostra "Confira seu e-mail" com o e-mail mascarado.
- `src/auth/provedor.ts`: o contrato do provedor de autenticação, com duas implementações:
  - `src/auth/provedor-supabase.ts`: Supabase Auth (`signInWithOtp`, `exchangeCodeForSession` ou `verifyOtp`), pelo `@supabase/ssr`. Precisa de `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`.
  - `src/auth/provedor-simulado.ts`: para desenvolvimento e testes. Não envia e-mail: o link fica em `/dev/caixa-de-entrada`. Cada link vale uma vez e por 1 hora; a sessão vale 7 dias, num cookie `httpOnly` assinado. É recusado em produção (`src/auth/escolher.ts`).
- `src/auth/servico.ts`: as regras, sem depender do Next. Criar conta com e-mail que já existe é recusado com "Este e-mail já tem conta. Use Entrar." e um link para Entrar; entrar sem conta, com "Não há conta com este e-mail. Crie uma conta.". Ao confirmar o link, a linha em `usuarios` é criada com o id do provedor (D-009) e o nome digitado. Quem tem estabelecimento vai a `/painel`; quem não tem, a `/estabelecimentos/novo`.
- `src/auth/validacao.ts`: e-mail e nome (até 120 caracteres). O erro aparece ao lado do campo e o que foi digitado continua lá. Enquanto envia, o botão fica desativado e diz "Enviando…".
- `src/auth/sessao.ts`: `usuarioAtual()` e `exigirUsuario()`, o "usuário atual" das rotas internas e da 05-01.
- `proxy.ts` (o antigo middleware): rota interna sem cookie de sessão vai a `/entrar`; com o Supabase, renova a sessão. A checagem que vale é `exigirUsuario()` em cada tela.
- "Sair" no menu das telas internas encerra a sessão e volta a `/entrar?saiu=1`.
- `src/auth/registro.ts`: única saída de log da autenticação; todo e-mail sai mascarado (`p***@exemplo.com`); desde a 05-02 (D-017, #57), os logs não levam e-mail nenhum. Um teste recusa `console.` em `src/auth`, `app` e `proxy.ts` fora dele.
- Telas provisórias: `/painel` (dentro da estrutura, com o seletor; as métricas vêm na 04-03) e `/estabelecimentos/novo` (o registro vem na 02-02).
- `src/data/banco.ts`: conexão única com o PostgreSQL pela `DATABASE_URL`.
- Testes: `tests/unit/auth-regras.test.ts` (validação, máscara, varredura de logs, escolha do provedor, proxy, texto do botão) e `tests/unit/auth-provedor-simulado.test.ts` (link de uso único, sessão e link vencidos, cookie adulterado), `tests/integration/autenticacao.test.ts` (criar conta, e-mail existente, entrar sem conta, Painel com estabelecimento, link reutilizado e vencido, sessão expirada, falha do provedor) e `tests/e2e/autenticacao.spec.ts` (os dois caminhos de ponta a ponta, e-mail duplicado, validação, botão enviando, rotas sem sessão, sair, link usado, axe). O Playwright migra o banco local antes e usa o provedor simulado.

Dependências novas: `@supabase/supabase-js` e `@supabase/ssr`.

Limites: o projeto Supabase ainda não existe (01-01d, #5); até lá, só o provedor simulado é exercitado. Ao criá-lo, configurar o modelo do e-mail de link e a URL de retorno `/auth/confirmar` no painel do Supabase. O limite de e-mails por hora do Supabase continua sendo o risco desta spec. T-012 segue em andamento: as rotas internas exigem sessão, e o acesso por estabelecimento entra com cada tela.

## Como testar

1. `npm ci`, `npx playwright install chromium`, `npm run db:up` e `npm run db:migrate`.
2. `npm run test:unit`: 76 testes passam, 14 da autenticação.
3. `npm run test:integration`: 41 testes passam, 7 da autenticação.
4. `npm run test:e2e`: faz o build e roda 18 testes, 7 da autenticação.
5. Manual: `npm run dev` (sem chaves do Supabase, usa o simulado). Abrir http://localhost:3000/entrar?modo=criar, criar uma conta, abrir http://localhost:3000/dev/caixa-de-entrada e tocar no link: chega a "Registrar estabelecimento". Abrir http://localhost:3000/painel numa janela anônima: vai a "Entrar".
