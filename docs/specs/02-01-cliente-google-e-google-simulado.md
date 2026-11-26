# Cliente Google e Google simulado

**Fase:** 2 · Conexão com o Google e avaliações · **Situação:** não iniciada · **Necessita:** 01-01

## O que faz

Cria o único módulo que conversa com a Google Business Profile API e uma versão simulada dele. O simulado permite desenvolver e testar tudo enquanto a aprovação do Google estiver pendente (D-001). Uma variável de ambiente escolhe entre o simulado e o real.

## O que não faz

- A tela de conexão: fica em 02-02.
- A busca agendada: fica em 02-04.
- A publicação das respostas: o módulo oferece a operação, quem a usa é 03-03.

## Concluído quando

- [ ] O módulo oferece: montar o endereço de consentimento OAuth, trocar o código por tokens, renovar o token de acesso, listar os perfis (locais) da conta, listar avaliações de um local desde uma data, ler a resposta já existente de uma avaliação e publicar uma resposta.
- [ ] Ao converter uma avaliação do Google, o módulo guarda só nome exibido, estrelas, texto, data, id e se já tem resposta do dono. Qualquer e-mail é descartado ali mesmo.
- [ ] Erros do Google viram tipos próprios: credencial revogada, limite de uso, indisponível, não encontrado.
- [ ] Tokens e segredos nunca aparecem em log, nem em mensagem de erro.
- [ ] O simulado reproduz: avaliações novas, paginação, avaliação já respondida pelo dono, credencial revogada, falha temporária e lentidão.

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

A escrever na entrega.

## Como testar

A escrever na entrega.
