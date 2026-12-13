# Casos de uso

**Projeto:** Mesa10 · **Versão:** 0.1 · **Data:** 2026-11-20

> **Em resumo:** quem usa o Mesa10 é o dono do estabelecimento, o convidado que só consulta, o cliente que assina e o próprio sistema, que responde as avaliações sozinho. Cinco jornadas não podem dar errado: conectar o estabelecimento ao Google, responder uma avaliação nova, ver as métricas, assinar e pagar, e escolher o tom da IA.

## Quem usa

| Quem | O que vem fazer aqui |
|---|---|
| Dono do estabelecimento (*root*) | Criar a conta, registrar e conectar estabelecimentos, escolher o tom da IA, ver métricas, assinar |
| Usuário convidado | Ver as métricas do estabelecimento |
| Sistema | Buscar avaliações novas, pedir a resposta à IA e publicá-la no Google |

## As jornadas

| Nº | Jornada | Quem | Não pode dar errado |
|---|---|---|---|
| UC-01 | Criar a conta, registrar o estabelecimento e conectar o Google | Dono (*root*) | sim |
| UC-02 | Uma avaliação nova chega, a IA responde e a resposta é publicada no Google | Sistema | sim |
| UC-03 | Abrir o painel e filtrar um período | Dono (*root*) ou convidado | sim |
| UC-04 | Assinar e pagar | Dono (*root*) | próxima versão |
| UC-05 | Escolher um tom de voz pré-definido para a IA | Dono (*root*) | sim |
| UC-06 | Convidar um usuário para ver as métricas | Dono (*root*) | não |

## UC-01 · Criar a conta, registrar o estabelecimento e conectar o Google

**Começa quando:** uma pessoa quer usar o Mesa10 para um estabelecimento.
**Precisa de:** o estabelecimento ter perfil no Google Business Profile e a pessoa ter a credencial de acesso à Google Business Profile API.

1. A pessoa cria a conta com nome e e-mail.
2. Ela registra o estabelecimento e informa a credencial do Google.
3. O sistema confere a credencial acessando a Google Business Profile API.
4. O sistema conclui o registro e torna a pessoa usuária *root* do estabelecimento.

**Termina com:** estabelecimento registrado e conectado ao Google, e a pessoa como *root* dele.

**Quando não dá certo**

| O que acontece | O que o sistema faz |
|---|---|
| A credencial é inválida ou não dá acesso ao perfil | Não registra o estabelecimento e diz que o acesso ao Google falhou. Nada fica salvo pela metade. |
| O estabelecimento não tem perfil no Google Business Profile | Não registra e explica que o perfil é obrigatório (FR-03). |
| A conexão cai no meio do registro | Não deixa registro incompleto. A pessoa pode tentar de novo. (deduzido) |
| O e-mail já tem conta | Avisa e leva a pessoa a entrar na conta existente. (deduzido) |
| O estabelecimento já está registrado por outra conta | Recusa e avisa. (deduzido) |
| A pessoa envia o registro duas vezes | Cria um só estabelecimento. (deduzido) |

## UC-02 · Uma avaliação nova chega, a IA responde e a resposta é publicada no Google

**Começa quando:** o sistema encontra uma avaliação nova no perfil de um estabelecimento registrado.
**Precisa de:** estabelecimento conectado (UC-01).

1. O sistema recebe a avaliação do Google.
2. O sistema monta o pedido à IA sem nome nem e-mail do autor, com o tom escolhido pelo *root*.
3. A IA escreve a resposta e deixa "[nome]" no lugar do nome (FR-06).
4. O sistema troca "[nome]" pelo primeiro nome do autor.
5. O sistema publica a resposta na página do estabelecimento no Google.
6. O sistema registra a avaliação como respondida.

**Termina com:** a avaliação tem uma resposta publicada no Google e conta como respondida no painel.

**Quando não dá certo**

| O que acontece | O que o sistema faz |
|---|---|
| A IA não responde ou demora demais | A avaliação fica pendente e o sistema tenta de novo depois. Nada é publicado pela metade. (deduzido) |
| O Google não aceita a publicação ou não responde | A resposta fica guardada e a publicação é tentada de novo. (deduzido) |
| A credencial do Google foi revogada ou expirou | O estabelecimento fica marcado como desconectado e o *root* é avisado. (deduzido) |
| A mesma avaliação é processada duas vezes | Responde uma só vez. (deduzido) |
| A avaliação já tem resposta feita pelo dono | Não responde por cima. (deduzido) |
| O autor não tem nome utilizável | Publica a resposta sem nome, sem deixar "[nome]" visível. (deduzido) |
| O custo mensal de IA chega ao teto | Pausa as respostas novas e avisa a equipe do dono do sistema. (deduzido) |

## UC-03 · Abrir o painel e filtrar um período

**Começa quando:** o *root* ou um convidado abre o painel de um estabelecimento.
**Precisa de:** acesso ao estabelecimento.

1. A pessoa abre o painel e vê as métricas do período padrão.
2. Ela escolhe um recorte fixo (este mês, mês passado, dois meses atrás, total) ou define um recorte flexível.
3. O sistema mostra total de comentários, estrelas por comentário, comentários respondidos, média por dia e por mês e os períodos de aumento drástico (FR-07 a FR-10).

**Termina com:** a pessoa vê as métricas do período escolhido.

**Quando não dá certo**

| O que acontece | O que o sistema faz |
|---|---|
| Não há avaliações no período | Mostra zeros e diz que não há avaliações no período. (deduzido) |
| O recorte passa de 90 dias | Não aceita e informa o limite de 90 dias. |
| A data inicial é depois da final | Pede para corrigir as datas. (deduzido) |
| Alguém tenta abrir um estabelecimento ao qual não tem acesso | Nega o acesso. (deduzido) |
| Os dados ainda não foram atualizados | Mostra o que há e a hora da última atualização. (deduzido) |

## UC-04 · Assinar e pagar (próxima versão)

**Começa quando:** o dono quer assinar o Mesa10.
**Precisa de:** conta criada (deduzido).

1. O dono escolhe assinar.
2. O sistema leva o pagamento ao intermediador de pagamentos (a escolher).
3. O intermediador confirma o pagamento ao sistema.
4. O sistema ativa a assinatura.

**Termina com:** assinatura ativa, visível para o dono do sistema na interface administrativa (FR-13).

**Quando não dá certo**

| O que acontece | O que o sistema faz |
|---|---|
| O pagamento é recusado | Não ativa a assinatura e mostra o motivo que o intermediador der. (deduzido) |
| O intermediador não responde | Não ativa nada sem confirmação e tenta de novo. (deduzido) |
| O aviso de pagamento chega duas vezes | Ativa uma só vez. (deduzido) |
| A assinatura vence ou é cancelada | Para de responder as avaliações. O que acontece com o acesso ao painel está em aberto (ponto 12). |

## UC-05 · Escolher um tom de voz pré-definido para a IA

**Começa quando:** o *root* abre a configuração do estabelecimento.
**Precisa de:** estabelecimento registrado.

1. O *root* vê a lista de tons de voz pré-definidos.
2. Ele escolhe um tom para o estabelecimento.
3. O sistema salva a escolha.

**Termina com:** as próximas respostas da IA usam o tom escolhido. Respostas já publicadas não mudam (deduzido).

**Quando não dá certo**

| O que acontece | O que o sistema faz |
|---|---|
| Um convidado tenta abrir a configuração do tom | Nega o acesso (FR-12). |
| Nenhum tom foi escolhido ainda | Usa um tom padrão (deduzido; qual é, ponto 10). |
| O salvamento falha | Mantém o tom anterior e avisa o *root*. (deduzido) |

## UC-06 · Convidar um usuário para ver as métricas

**Começa quando:** o *root* quer que outra pessoa veja as métricas de um estabelecimento (FR-11, FR-12, prioridade Deveria).
**Precisa de:** estabelecimento registrado.

1. O *root* informa o e-mail em "Convites" e envia o convite.
2. A pessoa recebe um link e entra, ou cria a conta, com aquele e-mail.
3. O sistema a torna convidada do estabelecimento e marca o convite como aceito.

**Termina com:** a pessoa convidada vê o Painel do estabelecimento, e nada mais.

**Quando não dá certo**

| O que acontece | O que o sistema faz |
|---|---|
| O *root* convida o próprio e-mail ou um e-mail que já tem acesso | Recusa e diz o motivo. |
| O *root* convida de novo um e-mail com convite pendente | Reenvia o mesmo convite e renova o prazo; não cria outro. |
| O e-mail não sai | O convite fica pendente e o *root* é avisado para enviar de novo. (deduzido) |
| Quem abre o link entrou com outro e-mail | Não aceita, explica e oferece sair. |
| O convite passou de 7 dias (ponto 19, mantido por Ivin em 2026-12-13) | Marca como expirado e explica; é preciso um convite novo. |
| O link já foi usado | Não aceita de novo e avisa. |
| O link está incompleto ou não existe | Diz que o link não vale. (deduzido) |
| Quem não é *root* tenta abrir "Convites" ou enviar um convite | Nega o acesso. |

## O que fica de fora

- UC-04 e todo o fluxo de assinatura e pagamento: próximos versão.

## Pontos em aberto

| Nº | Ponto | Depende de |
|---|---|---|
| 9 | Ordem e regras da assinatura: planos, período de teste, se a assinatura vem antes de registrar o estabelecimento | Cliente |
| 10 | Quais são os tons de voz pré-definidos e qual é o padrão | Cliente |
| 11 | Avaliações só com estrelas, sem texto: a IA responde? | Cliente |
| 12 | O que acontece com o painel e os dados quando a assinatura vence | Cliente |
