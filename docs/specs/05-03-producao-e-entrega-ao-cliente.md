# Produção e entrega ao cliente

**Fase:** 5 · Convites, privacidade e lançamento · **Situação:** não iniciada · **Necessita:** todas as tarefas anteriores

## O que faz

Coloca o MVP no ar com o Google real e deixa o cliente em condição de manter o sistema sozinho: ambiente de produção, monitoramento, verificação final de acessibilidade e um guia de operação.

## O que não faz

- Medições após o lançamento (qualidade das respostas, velocidade real): ficam como T-004 e T-008, medidas no piloto.

## Concluído quando

- [ ] Produção na Vercel e no Supabase em São Paulo, com variáveis de ambiente próprias e backup do banco ligado.
- [ ] O modo Google real funciona em produção com o acesso aprovado (T-001); se a aprovação não tiver saído, isso é registrado como bloqueio e o resto da tarefa segue.
- [ ] O deploy em produção só acontece a partir da branch principal com verificações aprovadas, e há um jeito documentado de voltar à versão anterior.
- [ ] Um monitor de disponibilidade avisa quando o sistema cai (Q-04), e falhas das tarefas agendadas e da IA geram alerta.
- [ ] Revisão de acessibilidade por teclado e leitor de tela em todas as telas, além do teste automático (T-007).
- [ ] Um guia de operação para o cliente: como rodar, variáveis de ambiente, como trocar segredos, como mudar o teto de IA e os tons, o que fazer quando um estabelecimento desconecta.
- [ ] O mapa de código está atualizado com todas as áreas criadas.

## Divisão em issues

Cada linha vira uma issue. A coluna "Concluído quando" diz quais itens daquela lista, pela posição, a issue entrega.

| Issue | Entrega | Concluído quando | Necessita |
|---|---|---|---|
| a | Produção, deploy pela branch principal e Google real | 1, 2, 3 | nada |
| b | Monitoramento e alertas | 4 | a |
| c | Revisão de acessibilidade em todas as telas | 5 | nada |
| d | Guia de operação para o cliente e mapa de código final | 6, 7 | a |

## Testes

- **Ponta a ponta:** UC-01, UC-02, UC-03, UC-05 e UC-06 no ambiente de teste com o Google real, quando aprovado.
- **Linhas do plano de testes:** T-001, T-003, T-007, T-008.

## Onde no código

Configuração na raiz, `docs/`, `AGENTS.md`.

## Vem de

NFR-02, NFR-04, NFR-05, D-001, D-003, D-005.

## Resultado da entrega

A escrever na entrega.

## Como testar

A escrever na entrega.
