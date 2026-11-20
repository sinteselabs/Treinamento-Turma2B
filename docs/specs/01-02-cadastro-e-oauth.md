# Cadastro e OAuth

**Fase:** 1 · Cadastro e recepção de avaliações · **Situação:** não iniciada · **Necessita:** 01-01

## O que faz

Permite registrar um estabelecimento e concluir a autorização OAuth do Google sem expor credenciais.

## Concluído quando

- [ ] Um usuário registra um estabelecimento somente após autorização válida.
- [ ] Credenciais OAuth não aparecem em tela, log ou resposta da IA.

## Testes

- **Integração:** fluxo OAuth contra Google simulado.
- **Ponta a ponta:** UC-01.
- **Linhas do plano de testes:** T-001, T-005.

## Onde no código

Áreas planejadas: cadastro, integração Google, controle de acesso e banco.

## Vem de

FR-01, FR-03, D-001, D-005.
