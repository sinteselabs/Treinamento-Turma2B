# Design system e estrutura das telas

**Fase:** 1 · Fundação · **Situação:** não iniciada · **Necessita:** 01-01

## O que faz

Cria o design system do repositório (cores, tipos, espaçamento e as peças que as telas já pedem, listadas em `docs/design.md`), uma logo provisória e a estrutura comum das telas internas: topo com logo, seletor de estabelecimento e menu, que mostra a cada papel só o que ele pode abrir.

## O que não faz

- Identidade visual final e logo definitiva: dependem do cliente (ponto 16). A logo e a paleta desta tarefa são provisórias e trocáveis só pelo design system.
- O conteúdo de cada tela: fica na tarefa de cada uma.

## Concluído quando

- [ ] Cores, tipos e espaçamento existem como variáveis do design system, e nenhuma tela escreve cor ou tamanho à mão.
- [ ] Existem as peças: botão, campo, cartão de métrica, grupo de botões de período, seletor de estabelecimento, escolha única, mensagem de erro, mensagem de vazio, tela de acesso negado e um invólucro de gráfico com alternativa em tabela.
- [ ] Texto e fundo têm contraste de pelo menos 4,5 para 1, e nenhuma informação depende só de cor.
- [ ] O que se toca no celular tem pelo menos 44 por 44 pixels.
- [ ] A estrutura funciona a partir de 360 px de largura; em telas largas o menu fica aberto.
- [ ] O menu esconde do convidado os itens "Tom da IA" e "Convites".
- [ ] Toda peça funciona pelo teclado e tem nome lido pelo leitor de tela.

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

A escrever na entrega.

## Como testar

A escrever na entrega.
