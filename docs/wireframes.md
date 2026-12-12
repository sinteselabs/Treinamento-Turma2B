# Telas

**Projeto:** Mesa10 · **Versão:** 0.1 · **Data:** 2026-11-20

> **Em resumo:** a primeira versão tem sete telas: entrar e criar conta, registrar estabelecimento, painel de métricas, tom da IA, convites, assinatura e interface administrativa. As pessoas as abrem no navegador do computador e do celular. O painel é a tela principal.

## As telas

| Tela | Quem vê | O que faz ali | Jornada |
|---|---|---|---|
| Entrar e criar conta | Qualquer pessoa | Cria a conta ou entra | UC-01 |
| Registrar estabelecimento | Dono (*root*) | Registra um estabelecimento conectando com o Google | UC-01 |
| Painel de métricas | Dono e convidado | Vê as métricas e filtra o período | UC-03 |
| Tom da IA | Dono (*root*) | Escolhe o tom de voz da IA | UC-05 |
| Convites | Dono (*root*) | Convida usuários para ver as métricas | UC-06 |
| Assinatura | Dono (*root*) | Assina e paga | UC-04 |
| Interface administrativa | Dono do sistema e equipe | Gerencia assinaturas, pagamentos e acessos | FR-13 |
| Minha conta | Dono e convidado | Vê o nome e o e-mail, exclui os estabelecimentos em que é *root* e exclui a conta | 05-02 (D-005) |

**Abertas em:** celular e computador. A largura mínima que precisa funcionar é 360 px (deduzido). Em telas mais largas, os cartões do painel ficam lado a lado e o menu deixa de ficar escondido. Quem tem mais de um estabelecimento troca entre eles por um seletor no topo de todas as telas, menos entrar e criar conta.
**Acessibilidade:** WCAG 2.2 nível AA (NFR-02). Toda ação funciona pelo teclado, todo botão e imagem tem nome que o leitor de tela lê, e nenhuma informação depende só de cor.

## Entrar e criar conta

```
[logo]
Entrar | Criar conta
  Nome          [__________]   (só em criar conta)
  E-mail        [__________]
  [Entrar ou Criar conta]
```

| O que há nela | O que faz |
|---|---|
| Nome, e-mail e botão | Cria a conta e leva a Registrar estabelecimento. Em quem já tem conta, leva ao Painel. |

**Enquanto carrega:** o botão fica desativado e mostra que está enviando.
**Quando algo está errado:** mostra o motivo ao lado do campo (e-mail já usado, campo vazio) e mantém o que foi digitado.
**Nota:** como a pessoa se autentica (senha, link por e-mail) é decisão da arquitetura. O wireframe não assume.

## Registrar estabelecimento

```
[logo]  [seletor de estabelecimento]
Registrar estabelecimento
  Autorize o Mesa10 a acessar o perfil no Google Business Profile.
  [Conectar com o Google]

(de volta do Google)
Registrar estabelecimento
  Qual perfil do Google registrar?
    (o) Restaurante do Centro
    ( ) Restaurante da Praia
  [Registrar estabelecimento]
```

| O que há nela | O que faz |
|---|---|
| Conectar com o Google | Leva à tela de consentimento do Google, onde o dono autoriza o Mesa10. Nenhuma credencial é digitada no Mesa10 (02-02). |
| Qual perfil do Google registrar? | Os perfis da conta do Google autorizada; o primeiro vem marcado |
| Registrar estabelecimento | Registra o perfil escolhido (estabelecimento, credencial e acesso *root* juntos) e leva ao Painel dele |
| Desconectados do Google | Só aparece se o usuário é *root* de algum estabelecimento desconectado: um link "Reconectar <nome>" para cada um (#12) |

**Reconectar** (`/estabelecimentos/novo?reconectar=<id>`, #12): a mesma tela, com o título "Reconectar <nome>". "Conectar com o Google" leva ao mesmo consentimento; de volta, a pergunta é "Qual é o perfil do Google deste estabelecimento?" e o botão é "Reconectar" ("Reconectando…"). Só o perfil do próprio estabelecimento é aceito: a credencial antiga é trocada pela nova, o estabelecimento volta a conectado e a tela leva ao Painel dele. Quem não é *root* do estabelecimento vê "Acesso negado". Estabelecimento já conectado: diz que está conectado, com link para o Painel.

```
[logo]  [seletor de estabelecimento]
Reconectar Restaurante do Centro
  O Mesa10 perdeu o acesso a este estabelecimento no Google. Autorize de novo...
  [Conectar com o Google]
```

**Enquanto carrega:** os botões mostram "Conectando ao Google…", "Registrando…" e "Reconectando…" e ficam desativados, para não enviar de novo.
**Quando algo está errado:** diz se o acesso ao Google falhou (negado no Google, credencial recusada ou conexão expirada), se a conta do Google não tem perfil no Google Business Profile (o perfil é obrigatório), se o perfil já foi registrado por outra conta ou, na reconexão, se o perfil escolhido não é o do estabelecimento, e mantém a tela para tentar de novo. Nada fica registrado nem reconectado pela metade.

## Painel de métricas

```
[logo]  [seletor de estabelecimento]  [menu]
Período: (Este mês) (Mês passado) (Dois meses atrás) (Total) (Personalizado: [de] [até])

[Total de comentários] [Respondidos] [Média por dia] [Média por mês]

Estrelas por comentário      [gráfico: quantidade de comentários por estrela, de 1 a 5]

Períodos com aumento drástico
  - positivo | de dd/mm a dd/mm | +N avaliações
  - negativo | de dd/mm a dd/mm | +N avaliações
```

| O que há nela | O que faz |
|---|---|
| Botões de período | Recalcula as métricas para o recorte fixo escolhido |
| Período personalizado | Recalcula para as datas escolhidas, no máximo 90 dias |
| Cartões e gráfico | Mostram as métricas do período |
| Lista de aumentos drásticos | Mostra os períodos em que as avaliações subiram de forma drástica, positivas e negativas |

**Enquanto carrega:** os cartões mostram um espaço reservado e o filtro já pode ser usado.
**Quando não há nada para mostrar:** os cartões mostram zero e a lista diz que não houve avaliações ou aumentos no período.
**Quando algo está errado:** período maior que 90 dias ou datas invertidas mostram o motivo ao lado do filtro. Se os dados não estão atualizados, mostra a hora da última atualização.
**Quando não pode ver:** quem não tem acesso ao estabelecimento vê uma mensagem de acesso negado e o seletor com os estabelecimentos que pode abrir.
**Nota:** o convidado vê esta tela sem o item de menu do Tom da IA.

## Tom da IA

```
[logo]  [seletor de estabelecimento]  [menu]
Tom de voz das respostas
  ( ) Tom 1   ( ) Tom 2   ( ) Tom 3 ...      (quais, ponto 10)
  [Salvar]
```

| O que há nela | O que faz |
|---|---|
| Lista de tons | Mostra os tons pré-definidos, com o atual marcado |
| Salvar | Guarda o tom. As próximas respostas usam o novo tom. |

**Enquanto carrega:** a lista aparece desativada até ter os dados.
**Quando algo está errado:** se o salvamento falha, mantém o tom anterior e avisa.
**Quando não pode ver:** o convidado não vê o item no menu, e quem abre o endereço direto recebe acesso negado (FR-12).

## Convites

```
[logo]  [seletor de estabelecimento]  [menu]
Convidar para ver as métricas
  E-mail [__________]  [Enviar convite]
Convidados: e-mail | situação (pendente, aceito, expirado)
```

| O que há nela | O que faz |
|---|---|
| E-mail e botão | Envia o convite |
| Lista de convidados | Mostra a situação de cada convite |

**Quando não há nada para mostrar:** diz que ainda não há convidados.
**Quando não pode ver:** só o *root* vê esta tela.
**Nota:** os casos de falha desta tela ficam para a tarefa que a construir (UC-06).

## Assinatura

```
[logo]  [menu]
Assinatura: situação (ativa, vencida, cancelada)
[Assinar] ou [ver cobranças]
```

| O que há nela | O que faz |
|---|---|
| Situação | Mostra se a assinatura está ativa |
| Assinar | Leva ao pagamento no intermediador (a escolher) e volta com o resultado |

**Enquanto carrega:** mostra "Aguardando confirmação do pagamento" até o intermediador confirmar.
**Quando algo está errado:** pagamento recusado mostra o motivo que o intermediador der, e a assinatura continua inativa.
**Nota:** planos e preços estão em aberto (ponto 9).

## Interface administrativa

```
[logo]  [menu admin]
Clientes: nome | assinatura | último pagamento | acessos
[filtro]  [lista]  [detalhe do cliente]
```

| O que há nela | O que faz |
|---|---|
| Lista de clientes | Mostra cada cliente com a situação da assinatura e do pagamento |
| Detalhe do cliente | Gerencia assinatura, pagamentos e acessos (FR-13) |

**Quando não há nada para mostrar:** diz que ainda não há clientes.
**Quando não pode ver:** só o dono do sistema e a equipe autorizada entram. Os demais veem acesso negado.
**Nota:** o que a equipe pode ver das avaliações dos clientes está em aberto (ponto 8). O detalhe desta tela sai da tarefa que a construir.

## Minha conta

Acrescentada na 05-02 (#25), por escolha de Eduardo; não estava no desenho original.

```
[logo]  [seletor de estabelecimento]  [menu]
Minha conta
  Nome / E-mail
Estabelecimentos em que você é responsável     (só para o root)
  <nome>  [ ] Entendo que ... não pode ser desfeito  [Excluir <nome>]
Excluir conta
  [ ] Entendo que ... não pode ser desfeito  [Excluir minha conta]
```

| O que há nela | O que faz |
|---|---|
| Nome e e-mail | Mostra os dados da conta |
| "Excluir <nome>" | Exclui o estabelecimento, com avaliações, respostas, convites e acessos, e revoga o acesso no Google, se nenhum outro estabelecimento usar a mesma conta Google |
| "Excluir minha conta" | Exclui a conta e leva a Entrar, que avisa "Sua conta foi excluída." |

**Confirmação:** cada exclusão pede a caixa "Entendo que ... não pode ser desfeito" marcada; o servidor também confere.
**Quando não pode:** quem é *root* de algum estabelecimento não exclui a conta; a tela diz quais estabelecimentos excluir antes (ponto 13).

## Como as pessoas se movem entre as telas

```
Entrar e criar conta -> cria a conta -> Registrar estabelecimento -> conecta o Google -> Painel
Entrar e criar conta -> entra -> Painel
Painel -> seletor de estabelecimento -> Painel de outro estabelecimento
Painel -> menu -> Tom da IA | Convites | Assinatura | Minha conta
Painel -> "Registrar outro" -> Registrar estabelecimento
```

A ordem entre criar a conta, assinar e registrar o estabelecimento depende do ponto 9.

## O que fica de fora

- Lista de avaliações individuais e edição de respostas: o cliente não pediu; as métricas são números somados.
- Tela de ajuda ou de perfil do usuário: não foi pedida.
