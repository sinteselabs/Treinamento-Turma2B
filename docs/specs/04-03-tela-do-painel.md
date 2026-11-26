# Tela do painel

**Fase:** 4 · Painel de métricas · **Situação:** não iniciada · **Necessita:** 01-03, 04-01, 04-02

## O que faz

Entrega o "Painel de métricas", a tela principal, como descrita em `docs/wireframes.md`: botões de período, período personalizado, cartões, gráfico de estrelas e lista de aumentos drásticos, para o *root* e o convidado.

## O que não faz

- Lista de avaliações individuais e edição de respostas: fora do escopo (`docs/wireframes.md`).

## Concluído quando

- [ ] Ao abrir, mostra as métricas do período padrão, "este mês" (deduzido).
- [ ] Trocar o período recalcula as métricas, e o período escolhido fica no endereço da página.
- [ ] O período personalizado acima de 90 dias ou com datas invertidas mostra o motivo ao lado do filtro.
- [ ] Enquanto carrega, os cartões mostram um espaço reservado e o filtro já funciona.
- [ ] Sem avaliações, os cartões mostram zero e a lista diz que não houve avaliações ou aumentos no período.
- [ ] A tela mostra a hora da última atualização e, se o estabelecimento estiver desconectado, o aviso de 02-04.
- [ ] Quem não tem acesso vê "acesso negado" e o seletor com os estabelecimentos que pode abrir.
- [ ] O gráfico de estrelas tem alternativa em tabela para leitor de tela, e positivo e negativo não dependem só de cor.
- [ ] Funciona a partir de 360 px; em telas largas, os cartões ficam lado a lado.

## Testes

- **Ponta a ponta:** UC-03 como *root* e como convidado: abrir, trocar recorte, período inválido, período vazio, estabelecimento sem acesso.
- **Ponta a ponta:** verificação automática de acessibilidade (axe) na tela.
- **Linhas do plano de testes:** T-007, T-008, T-012.

## Onde no código

Áreas planejadas: Aplicação web (`app/`), Design system (`src/ui/`).

## Vem de

UC-03, FR-07, FR-08, FR-09, FR-10, FR-11, NFR-02, NFR-03, NFR-04.

## Resultado da entrega

A escrever na entrega.

## Como testar

A escrever na entrega.
