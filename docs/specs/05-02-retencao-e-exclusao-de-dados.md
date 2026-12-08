# Retenção e exclusão de dados

**Fase:** 5 · Convites, privacidade e lançamento · **Situação:** não iniciada · **Necessita:** 02-03, 03-03

## O que faz

Faz valer os prazos de D-005: uma rotina diária apaga avaliações e respostas com mais de 90 dias, e o usuário pode excluir a própria conta, o que remove nome e e-mail. Também confere que nenhum dado pessoal sobra em logs do sistema.

## O que não faz

- O que acontece com os estabelecimentos de um *root* que exclui a conta: ponto 13, depende do cliente. Até a resposta, a exclusão é recusada enquanto a pessoa for *root* de algum estabelecimento, com o motivo na tela (deduzido). Se o cliente optar por transferir o *root*, a ordem é rebaixar primeiro e promover depois, na mesma transação (ver spec 02-02, ajuste de 2026-12-04).
- Prazo de backups e pedidos de titulares: ponto 15, depende do cliente.

## Concluído quando

- [ ] Uma rotina diária apaga avaliações com data de mais de 90 dias, junto com suas respostas.
- [ ] Um teste prova que, após a rotina, nenhuma avaliação com mais de 90 dias continua no banco.
- [ ] O usuário exclui a própria conta; nome, e-mail, acessos e convites dele somem.
- [ ] Um estabelecimento excluído leva junto avaliações, respostas, credencial, acessos e convites.
- [ ] Revisão dos logs de todas as rotas e tarefas: nenhum nome de autor, e-mail ou token aparece.

## Divisão em issues

Cada linha vira uma issue. A coluna "Concluído quando" diz quais itens daquela lista, pela posição, a issue entrega.

| Issue | Entrega | Concluído quando | Necessita |
|---|---|---|---|
| a | Rotina diária de retenção de 90 dias | 1, 2 | nada |
| b | Exclusão de conta e de estabelecimento | 3, 4 | nada |
| c | Revisão de logs sem dados pessoais nem tokens | 5 | nada |

## Testes

- **Integração:** rotina de retenção sobre uma carga com avaliações de 89, 90 e 91 dias; exclusão de conta de convidado; exclusão recusada para *root*.
- **Linhas do plano de testes:** T-005, T-013.

## Onde no código

Áreas planejadas: Dados (`db/`), Tarefas agendadas (`app/api/cron/`), Autenticação (`src/auth/`).

## Vem de

D-005, NFR-06, `docs/data-classification.md`.

## Resultado da entrega

A escrever na entrega.

## Como testar

A escrever na entrega.
