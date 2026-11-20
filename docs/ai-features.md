# Recursos de IA

**Projeto:** Mesa10 · **Versão:** 0.1 · **Data:** 2026-11-20

> **Em resumo:** a IA responde automaticamente às avaliações novas em português, usando o tom escolhido para cada estabelecimento. Ela não recebe nome nem e-mail do autor e não depende de aprovação, edição ou exclusão pelo dono.

## AI-01 · Resposta automática a avaliações novas

**Entrada:** texto da avaliação, quantidade de estrelas e tom de voz do estabelecimento. O nome e o e-mail do autor não entram no pedido ao modelo.

**Saída:** uma resposta em português que preserva o marcador `[nome]`; o sistema troca o marcador pelo primeiro nome do autor somente antes de publicar no Google.

**Fluxo:** ao identificar uma avaliação nova, o sistema gera a resposta e tenta publicá-la. Não há aprovação prévia nem edição ou exclusão manual pelo dono.

**Quando falha:** se a IA ou o Google falhar, a avaliação permanece pendente e o sistema tenta novamente. Se não houver nome utilizável, publica sem o marcador.

**Bom o bastante quando:** uma avaliação nova recebe uma resposta em português no tom escolhido, sem que nome ou e-mail do autor sejam enviados ao modelo.

## Limites

- A IA só trata avaliações novas de estabelecimentos conectados e com assinatura ativa.
- O custo mensal é acompanhado; ao atingir o teto definido, novas respostas ficam pausadas.
- O modelo e o fornecedor ainda serão decididos na arquitetura.
