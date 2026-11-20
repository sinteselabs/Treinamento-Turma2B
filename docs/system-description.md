# Descrição do sistema

**Projeto:** Mesa10 · **Versão:** 0.1 · **Data:** 2026-11-20

> **Em resumo:** Mesa10 é uma plataforma SaaS que centraliza as avaliações do Google de um ou mais estabelecimentos, responde a elas automaticamente com IA em tons de voz escolhidos pelo dono e mostra métricas para gerar insights. É para donos de estabelecimentos sem tempo para acompanhar e responder cada avaliação. Chega pelo navegador, no computador e no celular. A primeira versão fica de fora de outras redes sociais e das vendas do estabelecimento.

## O que é

Uma plataforma web, no modelo SaaS (Software as a Service, software vendido por assinatura), que reúne em um só lugar as avaliações que os estabelecimentos recebem no Google. Ela responde essas avaliações com inteligência artificial, em tons de voz personalizados, e mostra métricas ao longo do tempo para o dono tirar conclusões sobre o produto ou serviço. Deve ser intuitiva e de baixo custo.

## Problema e valor

- **O problema:** gargalo e desgaste em acompanhar e responder as avaliações recebidas no Google, por falta de tempo e pelo volume de comentários.
- **Quem tem:** os donos de estabelecimentos (os "clientes do cliente" no documento de descoberta).
- **Como é feito hoje:** à mão, avaliação por avaliação, quando sobra tempo.
- **O que muda com o produto:** as respostas saem automaticamente, no tom escolhido, e as métricas ficam visíveis em um painel.

## Quem usa

| Quem | O que precisa |
|---|---|
| Dono do estabelecimento (usuário *root*) | Registrar estabelecimentos, escolher o tom de voz da IA, convidar outras pessoas e ver as métricas |
| Usuário convidado | Ver as métricas do estabelecimento, sem acesso à configuração do tom da IA |
| Dono do sistema e equipe responsável | Papel previsto para a próxima versão, com assinaturas, pagamentos e acessos |
| Google Business Profile API (sistema externo) | Fornecer as avaliações e receber as respostas |

O autor da avaliação no Google não usa o sistema, mas o nome dele entra nele.

## Objetivos e sucesso

1. Tirar do dono o trabalho manual de responder avaliações.
2. Centralizar a gestão das avaliações em um só lugar.
3. Mostrar métricas que ajudem a retirar insights de valor sobre o produto.

**Como saberemos que deu certo:** ainda não dito pelo cliente (ponto em aberto 3). Um dado confirmado: volume de 50 a 100 comentários por semana.

## Como chega às pessoas

Site responsivo, usado no navegador do computador e do celular, no modelo SaaS e disponível em todo o Brasil. Idioma do produto: português (deduzido). As avaliações vêm da Google Business Profile API do estabelecimento.

## Escopo

- **Na primeira versão:** painel de métricas (limite de 90 dias), registro de estabelecimentos, resposta automatizada com IA em tons de voz pré-definidos e administração de acessos por convite.
- **Fora da primeira versão:** integração com outras redes sociais, integração com as vendas do estabelecimento, assinaturas, pagamentos e interface administrativa.
- **Depois:** o documento de descoberta descreve as duas integrações acima como expansões possíveis do sistema.

## Limites e contexto

- **Limites declarados:**
  - Primeira versão até um mês depois da aprovação da proposta e do início do desenvolvimento.
  - Teto de R$ 1.500 por mês para a aplicação, nele incluídos a hospedagem e a IA.
  - Baixo custo.
  - O cliente mantém o sistema depois da entrega.
  - O estabelecimento precisa ter perfil no Google Business Profile.
  - A IA não recebe dado pessoal: o nome do autor entra como "[nome]" e é trocado pelo primeiro nome depois; o e-mail é descartado.
  - Podem ser usados GitHub, Langfuse, Lore e agente de código.
- **Sistemas a conectar:** Google Business Profile API. O intermediador de pagamentos fica para a próxima versão.
- **Decidido pelo agente:**
  - Entendi que o dono do sistema é o cliente que nos contratou, e que ele vende assinaturas aos donos de estabelecimentos.
  - Entendi "site" como aplicação web responsiva.
  - Escrevi o idioma do produto como português.

## Pontos em aberto

| Nº | Ponto | Depende de |
|---|---|---|
| 1 | O dono do sistema é mesmo o cliente que nos contratou? | Cliente |
| 2 | O teto de R$ 1.500 por mês aparece em hospedagem e em IA: tomado como um teto único para os dois. Confirmar. | Cliente |
| 3 | Como saber que a plataforma deu certo | Cliente (etapa de requisitos) |
| 4 | O intermediador de pagamentos não foi escolhido nem confirmado | Cliente |
| 5 | Os estabelecimentos terem perfil no Google Business Profile não foi confirmado | Cliente |
| 6 | Como a Google Business Profile API autoriza o acesso (OAuth 2.0) e se exige aprovação prévia do Google. Pode afetar o prazo de um mês. | Pesquisa, etapa de arquitetura |
