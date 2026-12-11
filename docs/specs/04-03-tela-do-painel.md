# Tela do painel

**Fase:** 4 · Painel de métricas · **Situação:** entregue, em revisão · **Necessita:** 01-03, 04-01, 04-02

## O que faz

Entrega o "Painel de métricas", a tela principal, como descrita em `docs/wireframes.md`: botões de período, período personalizado, cartões, gráfico de estrelas e lista de aumentos drásticos, para o *root* e o convidado.

## O que não faz

- Lista de avaliações individuais e edição de respostas: fora do escopo (`docs/wireframes.md`).

## Concluído quando

- [x] Ao abrir, mostra as métricas do período padrão, "este mês" (deduzido).
- [x] Trocar o período recalcula as métricas, e o período escolhido fica no endereço da página.
- [x] O período personalizado acima de 90 dias ou com datas invertidas mostra o motivo ao lado do filtro.
- [x] Enquanto carrega, os cartões mostram um espaço reservado e o filtro já funciona.
- [x] Sem avaliações, os cartões mostram zero e a lista diz que não houve avaliações ou aumentos no período.
- [x] A tela mostra a hora da última atualização e, se o estabelecimento estiver desconectado, o aviso de 02-04.
- [x] Quem não tem acesso vê "acesso negado" e o seletor com os estabelecimentos que pode abrir.
- [x] O gráfico de estrelas tem alternativa em tabela para leitor de tela, e positivo e negativo não dependem só de cor.
- [x] Funciona a partir de 360 px; em telas largas, os cartões ficam lado a lado.

## Testes

- **Ponta a ponta:** UC-03 como *root* e como convidado: abrir, trocar recorte, período inválido, período vazio, estabelecimento sem acesso.
- **Ponta a ponta:** verificação automática de acessibilidade (axe) na tela.
- **Linhas do plano de testes:** T-007, T-008, T-012.

## Onde no código

Áreas planejadas: Aplicação web (`app/`), Design system (`src/ui/`).

## Vem de

UC-03, FR-07, FR-08, FR-09, FR-10, FR-11, NFR-02, NFR-03, NFR-04.

## Resultado da entrega

**Issue #22, 2026-12-11.** Tela em `app/painel/`, com testes em `tests/unit/painel.test.tsx` e `tests/e2e/painel.spec.ts`. Não há migração, dependência nova nem mudança em `src/`.

**Como funciona:**

- O endereço guarda a escolha: `/painel?estabelecimento=<id>&periodo=<este-mes|mes-passado|dois-meses-atras|total|personalizado>&de=AAAA-MM-DD&ate=AAAA-MM-DD`.
- O filtro recalcula ao tocar em "Aplicar", e não ao marcar o período, para a tela não mudar sozinha ao percorrer as opções pelo teclado (WCAG 3.2.2).
- As métricas chegam depois do restante da tela; enquanto isso aparecem os espaços reservados.

**Regras deduzidas nesta entrega (não vieram do cliente):**

- Período padrão "este mês", também quando o endereço traz um período desconhecido.
- Pontos 17 e 18: valem os padrões das specs 04-02 e 04-01.
- O aviso de desconectado aparece só para o *root*, como em 02-04. O convidado vê a hora da última atualização.
- Datas com ano fora de 1900 a 2099 são recusadas como inválidas.
- Com período inválido, a tela mostra o motivo e não mostra métricas.
- Trocar de estabelecimento pelo topo volta ao período padrão.

**Não verificado:** a revisão por teclado e leitor de tela feita por uma pessoa (T-007) e o tempo de carregamento em 4G (T-008, medido em produção).

## Como testar

1. `npm run db:up` e `npm run db:migrate`; depois `npm run dev`.
2. Crie a conta em `/entrar` (o link chega em `/dev/caixa-de-entrada`) e registre o estabelecimento com o Google simulado. O Painel abre em "Este mês".
3. Marque "Mês passado" e toque em "Aplicar": o endereço ganha `periodo=mes-passado` e os cartões mudam.
4. Em "Personalizado", use uma data inicial de mais de 90 dias antes da final: o motivo aparece junto do filtro.
5. Abra `/painel?estabelecimento=00000000-0000-4000-8000-000000000000`: aparece "Acesso negado" com o seletor.
6. Estreite a janela até 360 px: os cartões ficam um por linha, sem rolagem lateral.
7. `npm run test:unit` e `npm run test:e2e`: UC-03 como *root* e como convidado, com a verificação de acessibilidade (axe).
