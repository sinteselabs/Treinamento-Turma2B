# Design system e estrutura das telas

**Fase:** 1 · Fundação · **Situação:** entregue, em revisão no PR #39 · **Necessita:** 01-01

## O que faz

Cria o design system do repositório (cores, tipos, espaçamento e as peças que as telas já pedem, listadas em `docs/design.md`), uma logo provisória e a estrutura comum das telas internas: topo com logo, seletor de estabelecimento e menu, que mostra a cada papel só o que ele pode abrir.

## O que não faz

- Identidade visual final e logo definitiva: dependem do cliente (ponto 16). A logo e a paleta desta tarefa são provisórias e trocáveis só pelo design system.
- O conteúdo de cada tela: fica na tarefa de cada uma.

## Concluído quando

- [x] Cores, tipos e espaçamento existem como variáveis do design system, e nenhuma tela escreve cor ou tamanho à mão.
- [x] Existem as peças: botão, campo, cartão de métrica, grupo de botões de período, seletor de estabelecimento, escolha única, mensagem de erro, mensagem de vazio, tela de acesso negado e um invólucro de gráfico com alternativa em tabela.
- [x] Texto e fundo têm contraste de pelo menos 4,5 para 1, e nenhuma informação depende só de cor.
- [x] O que se toca no celular tem pelo menos 44 por 44 pixels.
- [x] A estrutura funciona a partir de 360 px de largura; em telas largas o menu fica aberto.
- [x] O menu esconde do convidado os itens "Tom da IA" e "Convites".
- [x] Toda peça funciona pelo teclado e tem nome lido pelo leitor de tela.

## Divisão em issues

Cada linha vira uma issue. A coluna "Concluído quando" diz quais itens daquela lista, pela posição, a issue entrega.

| Issue | Entrega | Concluído quando | Necessita |
|---|---|---|---|
| a | Variáveis de cor, tipo e espaçamento e as peças reaproveitadas | 1, 2, 3, 4, 7 | nada |
| b | Estrutura das telas: topo, seletor de estabelecimento e menu por papel | 5, 6 | a |

## Testes

- **Unitário:** cada peça renderiza com nome acessível; o menu mostra os itens certos para *root* e para convidado.
- **Ponta a ponta:** verificação automática de acessibilidade (axe) numa página de demonstração das peças.
- **Linhas do plano de testes:** T-007.

## Como é construído

- **Abordagem:** variáveis CSS como fonte única de cores, tipos e espaçamento, e componentes React acessíveis. Fontes gratuitas servidas pela própria aplicação, por custo e velocidade (NFR-04).
- **O que toca que outros usam:** todas as peças e a estrutura das telas. Todas as tarefas de tela dependem dela.
- **Risco:** trocar a paleta depois. Por isso nenhuma cor fica fora das variáveis.

## Onde no código

Áreas planejadas: Design system (`src/ui/`), Aplicação web (`app/`).

## Vem de

NFR-02, NFR-03, NFR-04, FR-12.

## Resultado da entrega

**01-03a (issue #7), 2026-12-06.** Itens 1, 2, 3, 4 e 7 concluídos. Entregues:

- `src/ui/tokens.css`: cores, tipos, espaçamento e medidas como variáveis CSS, a única fonte. Paleta **provisória** (ponto 16), com contraste conferido por teste: texto sobre fundo de 6,0 a 16,5 para 1; bordas e foco acima de 3 para 1.
- Fonte Inter por `next/font`, baixada no build e servida pela própria aplicação (NFR-04).
- Peças em `src/ui/`, com elementos nativos (botão, rádio, seletor, `details`), por isso teclado e leitor de tela funcionam sem código extra: `Botao`, `Campo`, `CartaoMetrica`, `BotoesDePeriodo`, `SeletorDeEstabelecimento`, `EscolhaUnica`, `MensagemDeErro`, `MensagemDeVazio`, `AcessoNegado`, `Grafico` (com a tabela equivalente) e `Logo` (provisória, vetorial: o "10" escrito com um garfo e um prato com uma estrela). O ícone da aba, `app/icon.svg`, repete o desenho; como imagem não lê variáveis CSS, um teste confere que as cores dele batem com os tokens.
- Nada depende só de cor: variação de métrica tem seta e texto ("Alta"/"Queda"), erro tem ícone e a palavra "Erro", período marcado tem ✓ e fundo, botão desabilitado tem borda tracejada.
- Vitrine em `/design-system` (`app/design-system/page.tsx`), fora da indexação, com dados inventados.
- Testes: `tests/unit/ui-pecas.test.tsx` (nome acessível de cada peça), `tests/unit/ui-tokens.test.ts` (contraste, alvo de 44 px, nenhum valor à mão em CSS nem estilo em linha) e `tests/e2e/design-system.spec.ts` (axe WCAG 2.2 AA, 360 px sem rolagem lateral, alvos de 44 por 44 px, período pelo teclado).

Dependências novas, só de desenvolvimento: `@testing-library/react`, `@testing-library/dom`, `happy-dom` (DOM dos testes unitários das peças) e `@axe-core/playwright`.

Limites: identidade, paleta, fonte e logo definitivas dependem do cliente (ponto 16); trocar é mudar `tokens.css`, `Logo.tsx` e `app/icon.svg`. A revisão manual com leitor de tela fica para a 05-03c.

**01-03b (issue #8), 2026-12-07.** Itens 5 e 6 concluídos; com eles, a spec inteira. Entregues:

- `src/ui/Estrutura.tsx`: estrutura comum das telas internas, com link "Pular para o conteúdo", topo (logo nova, que leva ao Painel), seletor de estabelecimento e menu. Quem tem um só estabelecimento vê o nome, sem seletor.
- Trocar de estabelecimento é um formulário GET para a própria tela, com o parâmetro `estabelecimento` e o botão "Abrir". Escolher na lista não muda de tela sozinho (WCAG 3.2.2), e funciona sem JavaScript.
- `src/ui/MenuPrincipal.tsx`: no celular, abre e fecha pelo botão "Menu" (`aria-expanded`); a partir de `--ponto-de-quebra-largo` (48rem) fica sempre aberto, em abas, sem o botão. A tela atual tem `aria-current="page"`, fundo, barra e sublinhado.
- `src/ui/menu.ts`: os itens e as rotas das telas internas (`/painel`, `/tom-da-ia`, `/convites`, `/estabelecimentos/novo`), e `itensDoMenu(papel)`, que deixa o convidado só com o "Painel" ("Registrar estabelecimento" saiu do menu dele na revisão do PR #52). Esconder o item não protege a tela: cada rota continua chamando `exigirAcesso`.
- Vitrine em `/design-system/estrutura` (`?papel=convidado` mostra o menu do convidado; `?lojas=1`, um só estabelecimento).
- `@media` não lê variável CSS: o valor de `--ponto-de-quebra-largo` é repetido nos `@media`, e o teste dos tokens só aceita esse valor.
- Testes: `tests/unit/ui-estrutura.test.tsx` (menu do *root* e do convidado, item atual, botão do menu, seletor) e `tests/e2e/estrutura.spec.ts` (axe a 360 px com o menu fechado e aberto e em tela larga; sem rolagem lateral; alvos de 44 px; menu pelo teclado; convidado sem os dois itens; troca de estabelecimento; pular para o conteúdo).

Limites: as rotas `/painel`, `/tom-da-ia`, `/convites` e `/estabelecimentos/novo` ainda não existem; cada tela vem na sua tarefa. Quais estabelecimentos e qual papel passar à estrutura vem da sessão (01-04) e do acesso (`exigirAcesso`). O menu precisa de JavaScript para abrir no celular.

## Como testar

1. `npm ci` e `npx playwright install chromium`.
2. `npm run test:unit`: 62 testes passam, 29 deles do design system e da estrutura.
3. `npm run test:e2e`: faz o build e roda 11 testes, 10 do design system e da estrutura.
4. Manual: `npm run dev` e abrir http://localhost:3000/design-system e http://localhost:3000/design-system/estrutura (e `?papel=convidado`). Navegar só com Tab, Shift+Tab, setas, Enter e Espaço; reduzir a janela a 360 px e abrir o menu.
