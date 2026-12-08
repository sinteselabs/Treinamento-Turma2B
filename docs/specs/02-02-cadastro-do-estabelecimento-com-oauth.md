# Cadastro do estabelecimento com OAuth

**Fase:** 2 · Conexão com o Google e avaliações · **Situação:** em andamento (issue a, #11, entregue; falta a reconexão, #12) · **Necessita:** 01-03, 01-04, 02-01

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
- [ ] Um estabelecimento desconectado é reconectado pela mesma tela, trocando a credencial antiga pela nova.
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

A escrever na entrega.

## Como testar

A escrever na entrega.
