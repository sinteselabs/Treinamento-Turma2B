# Autenticação de usuários

**Fase:** 1 · Fundação · **Situação:** não iniciada · **Necessita:** 01-02, 01-03

## O que faz

Entrega a tela "Entrar e criar conta" e a sessão do usuário. Uma pessoa cria a conta com nome e e-mail, entra, sai, e só vê as telas internas com sessão válida. Depois de criar a conta, vai a "Registrar estabelecimento"; quem já tem estabelecimento vai ao Painel.

## O que não faz

- Excluir a conta: fica em 05-02.
- Aceitar convite: fica em 05-01, que reaproveita esta entrada.

## Concluído quando

- [ ] Uma pessoa cria a conta com nome e e-mail e entra pelo link de entrada enviado por e-mail (D-007).
- [ ] Um e-mail que já tem conta não cria outra: a tela avisa e leva a entrar.
- [ ] Campo vazio ou e-mail inválido mostra o motivo ao lado do campo e mantém o que foi digitado.
- [ ] Enquanto envia, o botão fica desativado e mostra que está enviando.
- [ ] Toda rota interna sem sessão leva a "Entrar".
- [ ] Sair encerra a sessão.
- [ ] Nenhum log contém o e-mail completo do usuário.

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

A escrever na entrega.

## Como testar

A escrever na entrega.
