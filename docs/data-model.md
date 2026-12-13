# Modelo de dados

**Projeto:** Mesa10 · **Versão:** 0.1 · **Data:** 2026-11-20

> **Em resumo:** o sistema guarda usuários, estabelecimentos, o acesso de cada usuário a cada estabelecimento, as avaliações do Google (só dos últimos 90 dias), as respostas, o tom da IA e as assinaturas. Um usuário pode ter vários estabelecimentos. A regra que nunca pode quebrar: nome e e-mail do autor de uma avaliação nunca chegam à IA, e avaliações com mais de 90 dias não ficam guardadas.

## O que é guardado

| O quê | O que guarda | Quantos, mais ou menos |
|---|---|---|
| Usuário | Nome e e-mail de quem tem conta | Um por dono ou convidado |
| Estabelecimento | O perfil do Google conectado e o tom da IA escolhido | Um ou mais por dono |
| Acesso | Que usuário entra em que estabelecimento, como *root* ou convidado | Um por usuário e estabelecimento |
| Convite | O convite de um *root* para um e-mail ver as métricas | Poucos por estabelecimento |
| Credencial do Google | O acesso à Google Business Profile API de um estabelecimento | Uma por estabelecimento |
| Conexão com o Google pendente | A autorização do Google em andamento, até o dono escolher o perfil (D-013) | Poucas, cada uma vale 10 minutos |
| Tom de voz | Cada tom pré-definido que a IA pode usar | Poucos, definidos pela equipe |
| Avaliação | Estrelas, texto, nome do autor e data de uma avaliação do Google | De 50 a 100 por semana (ponto 6 sobre ser por estabelecimento), guardadas por 90 dias |
| Resposta | O texto respondido e publicado, com o tom usado | Uma por avaliação respondida |
| Assinatura | A assinatura de um dono e a situação dela. **Fora da primeira versão (D-006).** | Uma por dono (deduzido) |
| Pagamento | O que o intermediador confirmou de cada cobrança. **Fora da primeira versão (D-006).** | Um por cobrança |
| Uso de IA | O custo de IA do mês, para respeitar o teto | Um por mês |

## Como se relacionam

```
Usuário ──< Acesso >── Estabelecimento ──1:1── Credencial do Google
   │                        │  │
   │                        │  └── escolhe 1 ── Tom de voz
   │                        └──< Avaliação ──0..1── Resposta
   │
   ├──< Convite (para um Estabelecimento)
   ├──< Conexão com o Google pendente   (dura 10 minutos, D-013)
   └──< Assinatura ──< Pagamento   (fora da primeira versão, D-006)
Uso de IA: um registro por mês, para a aplicação toda
```

## Usuário

| Campo | O que é | Obrigatório | Regra |
|---|---|---|---|
| nome | Nome de quem tem conta | sim | - |
| e-mail | E-mail de quem tem conta | sim | Único no sistema |

**Quando um é apagado:** a pessoa exclui a própria conta na tela Minha conta (05-02): saem o nome, o e-mail, os acessos, as conexões pendentes com o Google e os convites endereçados ao e-mail dela. Enquanto for *root* de algum estabelecimento, a exclusão é recusada, e o banco também a recusa (D-008); antes ela exclui esses estabelecimentos, e o destino deles fora disso segue em aberto (ponto 13). O registro no Supabase Auth fica (D-015).
**Dados pessoais:** nome e e-mail. Detalhe em `data-classification.md`.

## Estabelecimento

| Campo | O que é | Obrigatório | Regra |
|---|---|---|---|
| perfil no Google | Identificação do perfil no Google Business Profile | sim | Único: um perfil só pode estar registrado uma vez |
| usuário Google | Id (`sub` do OpenID) do usuário Google que autorizou o acesso, sem e-mail nem nome; coluna `usuario_google` (migração `0011`) | não | Vazio nos registros anteriores à `0011`; trocado na reconexão. Decide se excluir o estabelecimento revoga a autorização no Google (D-019) |
| nome | Nome do estabelecimento | sim | - |
| tom de voz | O tom escolhido para a IA | sim | Um tom da lista pré-definida. Há um padrão até o *root* escolher (ponto 10). |
| situação | Conectado ou desconectado | sim | - |
| última atualização | Hora da última leitura bem-sucedida das avaliações no Google | não | Mostrada pelo Painel (02-03, 02-04) |
| importação concluída | Quando terminou a importação dos últimos 90 dias | não | Vazia enquanto não terminou; a recepção continua a importação de onde parou (02-03) |
| diferença na importação | Avaliações que o Google listou no período e não ficaram guardadas | não | Registrada também no log (02-03) |
| importação iniciada | Quando a importação dos últimos 90 dias começou | não | Fixa o período entre rodadas; ao terminar, a recepção lê a partir dela (02-03, #47) |
| próxima página da importação | Página do Google onde a importação continua | não | Vazia ao começar e ao terminar; a importação retoma dela (02-03, #47) |
| lendo até | Enquanto uma leitura do Google (rodada da recepção ou importação depois do registro) está em curso, até quando ela segura o estabelecimento; depois, a hora da última tentativa | não | Trava com vencimento: vencida ou vazia, está livre. A rodada começa por quem foi tentado há mais tempo (02-04, #47) |

**Situações:** conectado, desconectado. Vai a desconectado quando o Google recusa a credencial (UC-02) e volta a conectado quando o *root* informa uma credencial válida. (deduzido)
**Quando um é apagado:** some com suas avaliações, respostas, credencial, acessos e convites. (deduzido)
**Dados pessoais:** nenhum no próprio estabelecimento.

## Acesso

| Campo | O que é | Obrigatório | Regra |
|---|---|---|---|
| usuário | Quem tem o acesso | sim | - |
| estabelecimento | Onde tem o acesso | sim | Um acesso por par usuário e estabelecimento |
| papel | *root* ou convidado | sim | Cada estabelecimento tem exatamente um *root*, quem o registrou. O convidado só vê métricas. |

**Passar o *root* a outra pessoa:** rebaixar o *root* atual primeiro e promover o novo depois, na mesma transação. O inverso é recusado pelo índice `acessos_um_root`.

## Convite

| Campo | O que é | Obrigatório | Regra |
|---|---|---|---|
| e-mail | Para quem foi o convite | sim | - |
| estabelecimento | A que estabelecimento dá acesso | sim | - |
| situação | Pendente, aceito ou expirado | sim | - |

**Dados pessoais:** o e-mail de quem foi convidado.

## Credencial do Google

| Campo | O que é | Obrigatório | Regra |
|---|---|---|---|
| segredo | O que dá acesso à Google Business Profile API | sim | Nunca aparece em tela, log ou resposta da IA |

**Quando um é apagado:** apagada com o estabelecimento, ou quando o *root* a troca. (deduzido)
**Dados pessoais:** o cliente a classificou como dado pessoal. Como será protegida é decisão da arquitetura.

## Conexão com o Google pendente

Tabela `conexoes_google_pendentes` (02-02, D-013). Guarda o fluxo OAuth entre o clique em "Conectar com o Google" e a escolha do perfil.

| Campo | O que é | Obrigatório | Regra |
|---|---|---|---|
| usuário | Quem iniciou a conexão (o da sessão) | sim | Só esse usuário conclui a conexão |
| hash do `state` | SHA-256 do `state` do OAuth | sim | Único. O `state` em claro nunca é gravado |
| tokens cifrados | Tokens recebidos do Google, cifrados como a credencial (`v1.<kid>...`, D-010; o contexto da cifra é o id da conexão) | não | Preenchido no retorno do Google; apagado ao usar |
| expira em | Fim da validade | sim | 10 minutos depois da criação |
| usada em | Quando foi usada (registro, recusa ou falha) | não | Usada uma única vez; usada não guarda tokens |

**Quando um é apagado:** retenção curta. Os tokens somem ao registrar o estabelecimento, quando o Google recusa o acesso ou quando a conta não tem perfil. A linha vencida, usada ou não, é apagada quando qualquer usuário inicia uma nova conexão. Apagar o usuário apaga as conexões dele.
**Dados pessoais:** nenhum além do vínculo com o usuário; os tokens são segredo (ver `data-classification.md`).

## Avaliação

| Campo | O que é | Obrigatório | Regra |
|---|---|---|---|
| id no Google | Identificação da avaliação no Google | sim | Única por estabelecimento |
| estrelas | Nota de 1 a 5 | sim | - |
| texto | O que o autor escreveu | não | Pode estar vazio (ponto 11) |
| nome do autor | Nome mostrado no Google | não | Usado só para trocar "[nome]" ao publicar. Nunca vai à IA. |
| data | Quando o autor avaliou | sim | - |
| situação | Antiga (importada, não é respondida), pendente ou respondida | sim | - |
| respondida pelo dono | Se já tinha resposta do dono no Google quando entrou | sim | Só passa de não a sim (02-03) |

**Situações:** antiga, pendente, respondida. Avaliações importadas ao conectar o estabelecimento entram como antigas e nunca são respondidas. As que chegam depois entram como pendentes e viram respondidas quando a resposta é publicada, ou quando o dono responde direto no Google (02-04). (deduzido do que o cliente disse: a IA responde só as novas)
**Quando um é apagado:** é removida 90 dias depois da data da avaliação, junto com a resposta. (a contagem a partir da data da avaliação é deduzida)
**Dados pessoais:** nome do autor, e o texto pode conter dado pessoal escrito pelo autor.

## Resposta

| Campo | O que é | Obrigatório | Regra |
|---|---|---|---|
| avaliação | A avaliação respondida | sim | No máximo uma resposta por avaliação |
| texto | O texto publicado | sim | Já com o primeiro nome do autor no lugar de "[nome]" |
| tom de voz | O tom usado | sim | - |
| situação | Gerada, publicada ou com falha | sim | - |

**Quando um é apagado:** junto com a avaliação.
**Dados pessoais:** o primeiro nome do autor, dentro do texto.

## Tom de voz

| Campo | O que é | Obrigatório | Regra |
|---|---|---|---|
| nome | Como o tom aparece para o *root* | sim | Quais são os tons, ponto 10 |
| instrução | O que a IA recebe para escrever naquele tom | sim | Só a equipe altera |

## Assinatura e pagamento

> **Fora da primeira versão (D-006).** Estas tabelas não existem nas migrações. O intermediador e o modelo de assinatura dependem do cliente, na próxima versão.

| Campo | O que é | Obrigatório | Regra |
|---|---|---|---|
| dono | Quem assina | sim | - |
| situação | Ativa, vencida ou cancelada | sim | Só muda com confirmação do intermediador (UC-04) |
| referência do intermediador | Identificação da assinatura e das cobranças lá | sim | Cada confirmação do intermediador vale uma vez |
| valor e data de cada pagamento | O que foi cobrado e quando | sim | - |

**Quando um é apagado:** por quanto tempo ficam guardados não foi definido (ponto 13).
**Dados pessoais:** o vínculo com o dono.

## Uso de IA

| Campo | O que é | Obrigatório | Regra |
|---|---|---|---|
| mês | Mês de referência | sim | Um registro por mês |
| custo | Quanto a IA custou no mês | sim | Ao chegar ao teto, as respostas novas pausam (UC-02) |

## Campos de apoio

Campos que o banco preenche e que não aparecem nas tabelas acima:

| Tabela | Campo | O que é |
|---|---|---|
| usuários, estabelecimentos, acessos, convites | `criado_em` | Quando o registro foi criado |
| respostas | `criada_em` | Quando a resposta foi gerada |
| credenciais do Google | `atualizada_em` | Quando a credencial foi gravada ou trocada pela última vez |
| conexões com o Google pendentes | `criada_em` | Quando a conexão começou |
| tons de voz | `padrao` | Marca o tom usado até o *root* escolher outro. Só um tom pode ser o padrão. |

Textos obrigatórios (nome e e-mail do usuário, nome e instrução do tom, e-mail do convite) não aceitam valor vazio nem só com espaços.

## Regras que valem para todos

- Cada estabelecimento tem um só *root*, quem o registrou.
- Um usuário pode registrar mais de um estabelecimento (FR-02) e ter acesso a estabelecimentos de outros como convidado. Cada estabelecimento mostra só os próprios dados.
- Um perfil do Google só está registrado uma vez no sistema.
- Uma avaliação tem no máximo uma resposta, e uma avaliação nunca é respondida duas vezes.
- Nada com mais de 90 dias de data de avaliação fica guardado.
- Nome e e-mail do autor nunca vão para a IA.
- O convidado nunca altera o tom da IA.

## Dados que já existem

| Onde estão hoje | O que entra | Uma vez ou sempre | Quem confere |
|---|---|---|---|
| Google, no perfil do estabelecimento | As avaliações já existentes entram nas métricas, só as dos últimos 90 dias (deduzido, pelo limite de retenção) | Uma vez ao conectar o estabelecimento. Depois entram só as novas. | O sistema compara a quantidade importada com a que o Google informa. O squad confere na entrega. (deduzido) |

## O que não é guardado

- E-mail do autor da avaliação: é descartado.
- Avaliações e nomes de autores com mais de 90 dias.
- Dados de cartão: ficam com o intermediador de pagamentos (deduzido).
- As métricas e os períodos de aumento drástico: são calculados na hora, não guardados (deduzido).
