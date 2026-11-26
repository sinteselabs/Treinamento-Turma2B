# Mapa de código

> **Em resumo:** ainda não há código. As áreas abaixo serão criadas pelas tarefas do MVP; atualize este mapa junto de cada entrega.

## Como usar

Leia apenas a área indicada pela especificação da tarefa e os arquivos relacionados nela listados.

<!-- blueprint:planned -->
## Planejado

| Área | Caminho | O que existirá | Tarefa |
|---|---|---|---|
| Aplicação web | `app/` | Telas e rotas Next.js | 01-01 |
| Tarefas agendadas | `app/api/cron/` | Rotas chamadas pelo agendador: recepção, IA, retenção | 02-04 |
| Dados | `db/` | Esquema, migrações e acesso PostgreSQL | 01-01, 01-02 |
| Acesso | `src/access/` | Função única de autorização por papel | 01-02 |
| Autenticação | `src/auth/` | Conta, sessão e exclusão de conta | 01-04 |
| Design system | `src/ui/` | Cores, tipos, espaçamento e peças reaproveitadas | 01-03 |
| Integração Google | `src/google/` | OAuth, cliente da Business Profile API e versão simulada | 02-01 |
| Estabelecimentos | `src/establishments/` | Registro, reconexão e tom | 02-02 |
| Avaliações | `src/reviews/` | Importação, busca agendada e persistência | 02-03 |
| IA | `src/ai/` | Geração, publicação e teto de custo | 03-02 |
| Métricas | `src/metrics/` | Cálculo das métricas e aumentos drásticos | 04-01 |
| Convites | `src/invites/` | Envio e aceite de convites | 05-01 |
| Testes | `tests/` | Testes unitários, integração e ponta a ponta | 01-01 |
| Scripts | `scripts/` | `specs-para-issues.mjs`: gera e sincroniza as issues do GitHub a partir das specs; `project-mesa10.mjs`: leva as issues ao Project Mesa10 com Status, Data de registro e Type | já existe |
<!-- /blueprint:planned -->

## Convenções

- Stack e convenções de execução serão definidos pela tarefa 01-01.
- Não há caminhos gerados ou dependências para evitar nesta fase.
