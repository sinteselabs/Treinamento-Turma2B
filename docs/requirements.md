# Requisitos

**Projeto:** Mesa10 · **Versão:** 0.1 · **Data:** 2026-11-20

> **Em resumo:** o Mesa10 deve reunir as avaliações do Google de um ou mais estabelecimentos, respondê-las automaticamente com IA em um tom de voz escolhido pelo dono e mostrar métricas por período. Os usuários são o dono do estabelecimento, o convidado (só consulta) e o dono do sistema (administra assinaturas). Os limites que mais moldam o projeto são um mês de prazo, R$ 1.500 por mês e a regra de que a IA não recebe dado pessoal.

## O que o sistema é

Plataforma web SaaS para donos de estabelecimentos que não têm tempo de acompanhar e responder as avaliações do Google. O valor principal é tirar esse trabalho do dono e devolver a ele métricas para entender o que os clientes dizem.

## Requisitos funcionais

Prioridade como dada pelo cliente: **Deve** ou **Deveria**. FR-13 foi postergado para a próxima versão.

| Nº | Requisito | Prioridade | Vem de |
|---|---|---|---|
| FR-01 | Um usuário registra um estabelecimento no sistema. Quem o registra passa a ser o usuário *root* dele. | Deve | Descoberta: "Registro de estabelecimentos" |
| FR-02 | Um usuário registra mais de um estabelecimento. | Deve | Descoberta: "Registro de estabelecimentos" |
| FR-03 | O registro só é concluído se o sistema consegue acessar a Google Business Profile API do estabelecimento com a credencial fornecida pelo usuário. | Deve | Descoberta: "Registro de estabelecimentos" |
| FR-04 | O sistema responde automaticamente, com IA, as avaliações feitas na página do estabelecimento no Google. | Deve | Descoberta: "Resposta automatizada da IA" |
| FR-05 | A IA responde em um dos tons de voz pré-definidos. O tom é escolhido para o estabelecimento pelo usuário *root*. | Deve | Descoberta: "Resposta automatizada da IA" |
| FR-06 | A IA não recebe o nome do autor da avaliação. Ela deixa o marcador "[nome]" na resposta, e o sistema o troca pelo primeiro nome do autor antes de publicar. | Deve | Descoberta: "Resposta automatizada da IA" |
| FR-07 | O painel mostra: total de comentários, relação entre quantidade de estrelas e comentários, número de comentários respondidos, média de comentários por dia e por mês. | Deve | Descoberta: "Dashboard com métricas temporais" |
| FR-08 | O painel lista os períodos em que houve aumento drástico de avaliações, positivas e negativas. | Deve | Descoberta: "Dashboard com métricas temporais" |
| FR-09 | O painel pode ser filtrado por recorte fixo (este mês, mês passado, dois meses atrás, total) ou por recorte flexível definido pelo usuário. | Deve | Descoberta: "Dashboard com métricas temporais" |
| FR-10 | As métricas cobrem no máximo 90 dias. "Total" vale para esse limite (deduzido). | Deve | Descoberta: "O recorte de tempo limite é de 90 dias" |
| FR-11 | O usuário *root* convida outros usuários por convite. O convidado vê as métricas do estabelecimento. | Deveria | Descoberta: "Administração de acessos" |
| FR-12 | O convidado não acessa a configuração do tom da IA. | Deveria | Descoberta: "Administração de acessos" |
| FR-13 | O dono do sistema ou a equipe responsável gerencia, em uma interface administrativa, as assinaturas, os pagamentos e os acessos dos clientes. | Próxima versão | Descoberta: "Interface administrativa" |

## Quem pode o quê

| Tipo de usuário | Pode | Não pode | Requisito |
|---|---|---|---|
| Dono do estabelecimento (*root*) | Registrar estabelecimentos, escolher o tom da IA, convidar usuários, ver as métricas | Ver ou alterar estabelecimentos de outros donos (deduzido) | FR-01, FR-05, FR-11 |
| Usuário convidado | Ver as métricas do estabelecimento | Configurar o tom da IA. Convidar outros usuários (deduzido: só o *root* convida). | FR-11, FR-12 |
| Dono do sistema e equipe responsável | Gerenciar assinaturas, pagamentos e acessos dos clientes | Em aberto: se veem as avaliações e métricas dos clientes (ponto 8) | FR-13 |

## Requisitos não funcionais

Todos deduzidos, salvo onde dito. O cliente só disse que o sistema deve ser acessível por computador e celular.

| Nº | Requisito | Prioridade | Vem de |
|---|---|---|---|
| NFR-01 | O produto fala português do Brasil. | Deve | Deduzido |
| NFR-02 | As telas atendem a WCAG 2.2 nível AA. | Deve | Deduzido |
| NFR-03 | Todas as telas funcionam no computador e no celular, nas duas últimas versões do Chrome, Safari, Firefox e Edge. | Deve | Cliente: computador e celular. Navegadores deduzidos |
| NFR-04 | As telas principais carregam em até 3 segundos em uma conexão 4G. | Deve | Deduzido |
| NFR-05 | O sistema fica disponível 99% de cada mês. | Deve | Deduzido |
| NFR-06 | Nome e e-mail dos usuários só existem no banco de dados do sistema. Nenhum dado pessoal é enviado ao modelo de IA. | Deve | Cliente: seção de dados sensíveis |

## Limites

- Primeira versão em até um mês depois da aprovação da proposta e do início do desenvolvimento.
- Teto de R$ 1.500 por mês para a aplicação, hospedagem e IA incluídas (lido como um teto único; ponto 2).
- Baixo custo, e disponível em todo o Brasil.
- O cliente mantém o sistema depois da entrega.
- Cada estabelecimento precisa ter perfil no Google Business Profile.
- Volume esperado: 50 a 100 comentários por semana, confirmado pelo cliente.
- Pode usar GitHub, Langfuse, Lore e agente de código.

## Fora da primeira versão

- Integração com outras redes sociais.
- Integração com as vendas do estabelecimento.
- Assinaturas, pagamentos e a interface administrativa (FR-13).

## Como saberemos que deu certo

Nas palavras do cliente: a plataforma dá certo quando resolve o problema descrito e o número de assinantes aumenta. Na prática, o projeto deve aumentar o volume de respostas dadas aos comentários, gerar insights para o dono acompanhar mudanças nas métricas por período e permitir personalizar o contato com os clientes pelo tom da IA. O sucesso nas assinaturas depende de quão útil o sistema fica para os estabelecimentos. O cliente não deu meta numérica (ponto 7).

## Pontos em aberto

| Nº | Ponto | Depende de |
|---|---|---|
| 1 | O dono do sistema é mesmo o cliente que nos contratou? | Cliente |
| 2 | O teto de R$ 1.500 por mês vale para hospedagem e IA juntas? | Cliente |
| 3 | Intermediador e modelo de assinatura ficam para a próxima versão | Cliente |
| 4 | Os estabelecimentos terem perfil no Google Business Profile não foi confirmado | Cliente |
| 5 | Como a Google Business Profile API autoriza o acesso (OAuth 2.0) e se exige aprovação prévia do Google. Pode afetar o prazo de um mês. | Pesquisa, etapa de arquitetura |
| 6 | Os 50 a 100 comentários por semana valem por estabelecimento ou para o sistema todo? Muda o custo de IA. | Cliente |
| 7 | Metas numéricas de sucesso (por exemplo, percentual de avaliações respondidas ou número de assinantes) | Cliente |
| 8 | O dono do sistema e a equipe veem as avaliações e métricas dos estabelecimentos clientes? | Cliente |
