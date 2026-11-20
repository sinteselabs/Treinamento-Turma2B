# Design

**Projeto:** Mesa10 · **Versão:** 0.1 · **Data:** 2026-11-20

> **Em resumo:** o cliente não tem identidade visual pronta. Ela é uma entrega do projeto: um design system (as regras de cores, tipos e peças reaproveitadas) e uma logo, criados pelo squad. Nada visual está decidido ainda além disso, e tudo precisa passar por contraste e acessibilidade de nível AA.

## O que deve ser entregue

- **Design system:** as cores, os tipos, o espaçamento e as peças reaproveitadas (botão, campo, cartão, gráfico, seletor), escritos para o código usar. Fica dentro do repositório (deduzido).
- **Logo:** criada pelo projeto, não trazida pelo cliente. Em formato que funcione do tamanho de um ícone ao de uma tela cheia (deduzido: vetorial).

A frase do cliente foi "identidade visual é design system e tem que gerar a logo". Li como: não existe identidade pronta, e o design system e a logo são entregas. Se existir um material do cliente, é só dizer e esta seção passa a apontar para ele.

## Como deve parecer

Ainda não decidido. O cliente só disse que o sistema deve ser intuitivo e de baixo custo. As palavras de personalidade (por exemplo, até três) ficam para propor ao cliente (ponto 16).

## Cores, tipos e espaçamento

Ainda não decidido. O que já vale, venha qual vier a paleta:

- Texto e fundo com contraste de pelo menos 4,5 para 1, que é o que a WCAG 2.2 nível AA pede para texto comum (NFR-02).
- Nenhuma informação depende só de cor: positivo e negativo nas métricas também têm texto ou ícone.
- O que se toca no celular tem pelo menos 44 por 44 pixels (deduzido).
- Fontes que carreguem rápido e não dependam de serviço pago, por causa do custo e de NFR-04.

## Peças reaproveitadas (as que as telas já pedem)

| Peça | Onde aparece | Como é, em uma linha |
|---|---|---|
| Seletor de estabelecimento | Todas as telas após entrar | Lista para trocar de estabelecimento |
| Botões de período | Painel | Grupo de botões de escolha única, mais datas |
| Cartão de métrica | Painel | Número grande com um rótulo |
| Gráfico de estrelas | Painel | Barras de 1 a 5 estrelas |
| Lista de períodos | Painel | Linhas com tipo (positivo, negativo), datas e quantidade |
| Escolha de tom | Tom da IA | Lista de opções de escolha única |
| Mensagem de erro e de vazio | Todas | Texto curto junto ao que falhou |

## Regras para uma tarefa

- Cor, tamanho e fonte vêm do design system, nunca escritos à mão numa tela.
- Se uma peça não existe no design system, ela é criada lá primeiro e depois usada.
- Quem muda o design system: o squad, e o cliente aprova a identidade (ponto 16).

## O que foi decidido e o que não foi

- **Decidido:** a identidade visual e a logo são entregas do projeto, e o design system é a fonte de cores, tipos e peças.
- **Não decidido:** a personalidade, a paleta, as fontes, o desenho da logo, se ela é gerada por uma ferramenta de IA ou desenhada pelo squad, e quem aprova (ponto 16, depende do cliente e do squad).
