# Pesquisa

**Projeto:** Mesa10 · **Versão:** 0.1 · **Data:** 2026-11-20

> **Em resumo:** foram pesquisadas seis perguntas. O acesso ao Google será por OAuth no projeto do Mesa10; o stack será Next.js com PostgreSQL; e a hospedagem será Vercel e Supabase em São Paulo. Para a IA, recomendo o Claude Haiku 5.5; para pagamentos, o Asaas; e para dados pessoais, minimização, retenção limitada e proteção desde a concepção.

Critérios usados, vindos do estado do projeto: prazo de um mês, teto de R$ 1.500 por mês para hospedagem e IA, baixo custo, disponível em todo o Brasil, o cliente mantém o sistema depois da entrega e a IA não recebe dado pessoal. Câmbio usado nas contas: R$ 5,87 por dólar, de 18/11/2026 (fonte de notícias, não oficial).

## Como o sistema acessa as avaliações do Google, e quanto isso afeta o prazo?

- **Decisão:** em aberto. Recomendo um único projeto do Mesa10 no Google Cloud, com acesso aprovado pelo Google, e cada dono autorizando o acesso ao próprio perfil por OAuth 2.0.
- **Motivo:** é a única forma que a documentação do Google descreve para uma plataforma ler e responder avaliações de vários donos. O acesso à API é concedido por projeto do Google Cloud, não por usuário, então "uma chave por dono" não funciona.
- **O que a documentação diz:**
  - Toda chamada à API exige autorização OAuth 2.0. O dono entra com a conta Google, dá consentimento uma vez, e a plataforma guarda um token de renovação para agir depois em nome dele. O consentimento pode ser revogado pelo dono.
  - A plataforma pode responder avaliações em nome do dono, e gerentes também podem responder pela API.
  - A API não é aberta ao público: é preciso pedir acesso por formulário. O candidato precisa gerenciar um perfil verificado e ativo há mais de 60 dias, com site, e os pedidos são analisados em até 14 dias. Enquanto a cota for 0 consultas por minuto, o projeto não foi aprovado. Aprovado, a cota padrão é de 300 por minuto.
  - Mesmo com acesso à API, só se consulta o perfil ao qual o usuário tem acesso.
  - Há notificações de avaliação nova por Cloud Pub/Sub, mas a configuração é por conta do Google e exige tópico próprio. Com 50 a 100 comentários por semana, consultar as avaliações a cada 15 minutos é mais simples e cabe na cota (deduzido).
- **Alternativas:** (B) cada dono traz o próprio projeto e a própria credencial, como no documento de descoberta: cada um teria de pedir e ter aprovado o acesso, com perfil de mais de 60 dias e site, o que não cabe em um produto de assinatura.
- **Efeito no prazo:** a análise leva até 14 dias, dentro de um mês de projeto. Enquanto não vem, o squad constrói contra um Google simulado (deduzido).
- **Fontes:**
  - Google, "Prerequisites", developers.google.com/my-business/content/prereqs, lido em 2026-11-20.
  - Google, "Frequently Asked Questions", developers.google.com/my-business/content/faq, lido em 2026-11-20.
  - Google, "OAuth setup", developers.google.com/my-business/content/oauth-setup, lido em 2026-11-20.
  - Google, "Implement OAuth with Business Profile APIs", developers.google.com/my-business/content/implement-oauth, lido em 2026-11-20.
  - Google, "Manage real-time notifications", developers.google.com/my-business/content/notification-setup, lido em 2026-11-20.
  - Só os resultados de busca foram lidos, não as páginas inteiras.

## Onde hospedar a aplicação e o banco de dados?

- **Decisão:** em aberto. Recomendo Vercel (região de São Paulo) para a aplicação e Supabase (região de São Paulo) para o banco PostgreSQL.
- **Motivo:** custo baixo (cerca de US$ 45 a 50 por mês, uns R$ 265 a 295), as duas peças têm região em São Paulo, e o cliente, que mantém o sistema depois, não precisa cuidar de servidor.
- **Custo, no uso esperado:**

| Serviço | Plano | Por mês | Onde o custo sobe |
|---|---|---|---|
| Vercel | Pro, US$ 20 por pessoa que publica, 1 incluída | US$ 20 | Cada pessoa a mais que publica (+US$ 20). Uso de CPU em São Paulo a US$ 0,221 por hora acima do crédito incluído. |
| Supabase | Pro, US$ 25 mais computação | US$ 25 a 30 | Banco acima de 8 GB (US$ 0,125 por GB), computação maior, tráfego acima de 250 GB. |

  O plano Hobby da Vercel limita tarefas agendadas a uma por dia, o que não serve para consultar avaliações a cada 15 minutos. O plano gratuito do Supabase pausa o projeto após 7 dias parado e não faz backup automático.
- **Alternativas:** (B) Google Cloud, com Cloud Run e Cloud SQL em São Paulo. O Cloud SQL existe na região, mas o preço de lá não foi lido, e há mais configuração a manter. (C) Servidor virtual em data center brasileiro. Não foi pesquisado. Tende a ser o mais barato, mas o cliente passa a cuidar de atualizações, backup e segurança.
- **Fontes:**
  - Vercel, "Fluid compute pricing", vercel.com/docs/fluid-compute/pricing, lido em 2026-11-20.
  - Vercel, "Usage & Pricing for Cron Jobs", vercel.com/docs/cron-jobs/usage-and-pricing, lido em 2026-11-20.
  - Vercel, "Pro plan" e "A more flexible Pro plan", vercel.com, lidos em 2026-11-20.
  - Supabase, "Pricing", supabase.com/pricing, lido em 2026-11-20.
  - Supabase, "Billing FAQ", supabase.com/docs/guides/platform/billing-faq, lido em 2026-11-20.
  - Fonte de terceiros: getdeploying.com/supabase (região de São Paulo), e dreamhost.com/pt/guias/supabase (exemplo de custo de computação), lidos em 2026-11-20.
  - Google Cloud, "Cloud SQL pricing", cloud.google.com/sql/pricing, lido em 2026-11-20: o preço de São Paulo não apareceu.

## Qual stack usar?

- **Decisão:** em aberto. Recomendo TypeScript de ponta a ponta: Next.js (React) para as telas e a API, PostgreSQL para os dados e tarefas agendadas para consultar o Google.
- **Motivo:** cabe em um mês com quatro pessoas, é uma linguagem só para telas e servidor, roda direto na Vercel e é comum de se manter por outra equipe.
- **Alternativas:** (B) Python com Django, que já traz uma interface administrativa pronta e ajudaria no FR-13. (C) PHP com Laravel, muito usado no Brasil. As duas dão conta; a diferença está em qual o squad domina mais.
- **Fontes:** nenhuma lida nesta sessão. A comparação é de conhecimento geral, e o que o squad domina não foi dito.

## Qual modelo de IA escreve as respostas?

- **Decisão:** em aberto. Recomendo o Claude Haiku 5.5 (`claude-haiku-5-5`), pela API da Anthropic.
- **Motivo:** o custo é o menor: US$ 0,10 por milhão de tokens de entrada e US$ 0,50 por milhão de saída, para pedidos de até 100 mil tokens.
- **Custo estimado:** um pedido de 600 tokens de entrada e 200 de saída (estimativa, não medida) custa cerca de US$ 0,00016, perto de R$ 0,001. Com 100 comentários por semana (cerca de 433 por mês) em um estabelecimento: perto de R$ 0,41 por mês. Com 100 estabelecimentos nesse volume: perto de R$ 41 por mês.

| Modelo | Entrada / saída por milhão de tokens | Por resposta | 100 estabelecimentos, por mês |
|---|---|---|---|
| Claude Haiku 5.5 | US$ 0,10 / US$ 0,50 | R$ 0,001 | perto de R$ 41 |
| Claude Sonnet 5.5 | US$ 2 / US$ 10 | R$ 0,019 | perto de R$ 815 |

- **Alternativas:** (B) Claude Sonnet 5.5: respostas possivelmente melhores, mas o custo é vinte vezes maior e consome boa parte do teto com muitos estabelecimentos. Outros fornecedores de IA não foram pesquisados.
- **Fontes:**
  - Anthropic, "Pricing", platform.claude.com/docs/en/about-claude/pricing, lido em 2026-11-20 (só o trecho que apareceu na busca).
  - Fonte de terceiros: vktr.com, mixed-news.com, developersdigest.tech, para preços de Haiku 5.5 e de Sonnet 5.5, lidos em 2026-11-20.

## Qual intermediador de pagamentos usar nas assinaturas?

- **Decisão:** em aberto, e é do dono do sistema (ponto 3). Recomendo o Asaas.
- **Motivo:** é brasileiro, tem assinaturas recorrentes por cartão, boleto e Pix, não tem mensalidade fixa e a taxa é por cobrança recebida.
- **Custos:** Pix e boleto custam R$ 1,99 por cobrança (R$ 0,99 nos 3 primeiros meses). Cartão de crédito a partir de R$ 0,49 mais 1,99% (taxa promocional inicial) ou 2,99% para assinaturas, no preço padrão. As taxas saem do que o dono do sistema recebe, não do teto de R$ 1.500.
- **Alternativas:** (B) Stripe, que tem assinaturas e Pix. Os preços para o Brasil não puderam ser lidos: a página que abri mostrava as taxas da Europa.
- **Fontes:**
  - Asaas, "Preços e taxas", asaas.com/precos-e-taxas, lido em 2026-11-20.
  - Asaas, "Cobrança por cartão", asaas.com/cobranca-cartao, lido em 2026-11-20.
  - Stripe, "Subscriptions" (Brasil), stripe.com/br/billing/subscriptions, lido em 2026-11-20.

## Como tratar os dados pessoais?

- **Decisão:** em aberto. Recomendo guardar somente os dados necessários, limitar avaliações e respostas a 90 dias, não enviar nome ou e-mail à IA, restringir o acesso por papel e proteger credenciais OAuth e dados pessoais desde a concepção do produto.
- **Motivo:** atende à regra já definida de a IA não receber dado pessoal e aos princípios de necessidade, segurança e prevenção da LGPD, sem colocar um custo incompatível com o prazo e o orçamento.
- **Alternativas:** (B) anonimizar automaticamente todo o texto de avaliações antes de enviá-lo à IA; aumenta a proteção, mas pode apagar o contexto necessário para responder e não garante remover toda referência identificável. (C) enviar o texto e quaisquer identificadores disponíveis ao modelo; descartado porque contraria o critério declarado de não enviar dados pessoais à IA.
- **Fontes:**
  - Lei nº 13.709/2018 (LGPD), arts. 6º, 46 e 49, Planalto, lida em 2026-11-20.
  - ANPD, *Guia Orientativo sobre Segurança da Informação para Agentes de Tratamento de Pequeno Porte*, lido em 2026-11-20.

## Não verificado

- Se a tela de consentimento OAuth do Mesa10 precisa de verificação do aplicativo pelo Google, e quanto isso leva. Não foi lido. Pode afetar o prazo. Vai para o plano de testes.
- Se há cobrança pelo uso da Google Business Profile API: não apareceu nas páginas lidas.
- Que o Google aceita o perfil do dono do sistema (ou de um cliente dele) nos critérios do pedido de acesso, e a data da análise. Depende do cliente.
- O preço do Cloud SQL em São Paulo, de servidores virtuais brasileiros e das taxas da Stripe no Brasil.
- Os tokens por resposta, estimados e não medidos. Haiku 5.5 usa um tokenizador que, segundo uma fonte, conta cerca de 30% a mais de tokens. Não está nas contas.
- O que o squad domina: decide a escolha do stack.
- O câmbio muda; os preços em dólar são de outubro e novembro de 2026.
- A base legal aplicável a cada operação, a política de privacidade, os prazos de backup e o procedimento de atendimento a titulares e incidentes. Precisam de revisão jurídica antes do lançamento.
