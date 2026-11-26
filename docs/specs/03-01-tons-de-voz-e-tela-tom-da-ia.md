# Tons de voz e tela Tom da IA

**Fase:** 3 · Resposta automática com IA · **Situação:** não iniciada · **Necessita:** 01-03, 01-04, 02-02

## O que faz

Entrega a tela "Tom da IA". O *root* vê os tons pré-definidos, com o atual marcado, escolhe um e salva. As próximas respostas usam o novo tom; as já publicadas não mudam.

## O que não faz

- Criar ou editar tons pela tela: só a equipe altera os tons (`docs/data-model.md`).
- Definir quais são os tons e qual é o padrão: depende do cliente (ponto 10). Até lá, os tons provisórios de 01-02 são usados, e trocar por definitivos é só mudar a carga de tons.

## Concluído quando

- [ ] O *root* vê a lista de tons, com o atual marcado, e salva outro.
- [ ] Um estabelecimento sem escolha usa o tom padrão.
- [ ] Se salvar falha, o tom anterior continua e a tela avisa.
- [ ] Enquanto carrega, a lista aparece desativada.
- [ ] O convidado não vê o item no menu, e quem abre o endereço direto recebe acesso negado, inclusive pela rota de gravação (FR-12).

## Testes

- **Integração:** salvar o tom como *root*; tentativa de salvar como convidado recusada no servidor.
- **Ponta a ponta:** UC-05 com o *root*; convidado recebe acesso negado.
- **Linhas do plano de testes:** T-012.

## Onde no código

Áreas planejadas: Aplicação web (`app/`), Estabelecimentos (`src/establishments/`).

## Vem de

UC-05, FR-05, FR-12.

## Resultado da entrega

A escrever na entrega.

## Como testar

A escrever na entrega.
