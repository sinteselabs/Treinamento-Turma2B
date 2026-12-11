# Mapa de código

> **Em resumo:** existe o esqueleto Next.js com testes (01-01a). As demais áreas serão criadas pelas tarefas do MVP; atualize este mapa junto de cada entrega.

## Como usar

Leia apenas a área indicada pela especificação da tarefa e os arquivos relacionados nela listados.

## Existente

| Área | Caminho | O que há |
|---|---|---|
| Aplicação web | `app/` | `app/layout.tsx` (`lang="pt-BR"`, fonte e variáveis do design system), `app/page.tsx` (página inicial) `app/design-system/page.tsx` (vitrine das peças, onde roda o axe), `app/design-system/estrutura/page.tsx` (vitrine da estrutura) e `app/icon.svg` (ícone da aba); da 01-04: `app/entrar/` (Entrar e criar conta, com as Server Actions), `app/auth/confirmar/route.ts` (volta do link), `app/painel/` (provisória) e `app/dev/caixa-de-entrada/` (só com o provedor simulado); da 02-02: `app/estabelecimentos/novo/` (Registrar estabelecimento e, com `?reconectar=<id>`, a reconexão: `page.tsx`, Server Actions em `acoes.ts`), `app/google/retorno/route.ts` (retorno do OAuth) e `app/dev/google/consentimento/` (consentimento do Google simulado, 404 com o real); da 03-01: `app/tom-da-ia/` (Tom da IA: `page.tsx`, `FormularioDeTom.tsx`, Server Action em `acoes.ts`, `loading.tsx`); da 04-03: `app/painel/` (Painel de métricas: `page.tsx`, filtro de período em `Filtro.tsx` e `periodo.ts`, cartões e gráfico em `VisaoDasMetricas.tsx` e `Metricas.tsx`, `Esqueleto.tsx`, `formato.ts`); da 05-01: `app/convites/` (Convites: `page.tsx`, `Convidados.tsx`, Server Actions em `acoes.ts`, e `aceitar/` com a rota do link do convite e a tela `situacao/`) |
| Estabelecimentos | `src/establishments/` | Da 02-02: `state.ts` (state do OAuth, só o hash é guardado), `conexao.ts` (conexão pendente com o Google, D-013: iniciar, concluir o retorno, listar os perfis), `registro.ts` (estabelecimento, credencial e *root* numa transação), `escolha.ts` (criar, já registrado, reconectar, de outra conta ou outro perfil), `reconexao.ts` (#12: estabelecimento pedido, desconectados do usuário, troca da credencial), `mensagens.ts` (textos das recusas) e, da 03-01, `tom.ts` (listar, ler e salvar o tom; salvar só com *root*) |
| Autenticação | `src/auth/`, `proxy.ts` | `src/auth/provedor.ts` (contrato), `src/auth/provedor-supabase.ts` e `src/auth/provedor-simulado.ts`, `src/auth/escolher.ts` (qual usar), `src/auth/servico.ts` (regras de entrar e criar conta), `src/auth/sessao.ts` (`usuarioAtual`, `exigirUsuario`), `src/auth/usuarios.ts` (consultas), `src/auth/validacao.ts` e `src/auth/registro.ts` (log com e-mail mascarado); `proxy.ts` leva rota interna sem sessão a Entrar |
| Design system | `src/ui/` | `src/ui/tokens.css` (única fonte de cores, tipos, espaçamento e medidas, provisória), `src/ui/base.css` (estilos globais) e as peças, exportadas por `src/ui/index.ts`: `Botao`, `Campo`, `CartaoMetrica`, `BotoesDePeriodo`, `SeletorDeEstabelecimento`, `EscolhaUnica`, `MensagemDeErro`, `MensagemDeVazio`, `AcessoNegado`, `Grafico`, `Logo` (provisória) e a estrutura das telas internas: `src/ui/Estrutura.tsx` (topo, seletor e menu), `src/ui/MenuPrincipal.tsx` e `src/ui/menu.ts` (itens e rotas do menu, por papel) |
| Testes | `tests/unit/`, `tests/integration/`, `tests/e2e/` | Vitest em `unit` e `integration` (conecta no PostgreSQL local); Playwright em `e2e` |
| Dados | `db/`, `compose.yaml` | `db/migrate.mjs` (executor), `db/migrations/` (`0001` a `0010`; a `0004` é a conexão com o Google pendente, a `0005` a importação de avaliações, a `0006` os tons provisórios, a `0007` a trava e a importação retomável, a `0008` a fila da IA e os tokens do mês, a `0009` os avisos do teto e a `0010` os índices das métricas), `db/seed.mjs` (dados de desenvolvimento) e `db/local.mjs` (exige banco local); o compose sobe o PostgreSQL 17 local |
| Dados protegidos | `src/data/` | `src/data/cifra.ts` (com identificador de chave) e `src/data/credenciais.ts`: credencial do Google cifrada; `src/data/banco.ts`: conexão com o PostgreSQL |
| Integração Google | `src/google/` | Da 02-01: `cliente.ts` (contrato `ClienteGoogle`, do qual os outros módulos dependem), `escolher.ts` (`clienteGoogle()`: real ou simulado, por `MESA10_GOOGLE`), `cliente-real.ts` e `http.ts` (`fetch` nativo, D-012), `endpoints.ts` (todos os endereços do Google), `conversao.ts` (avaliação sem e-mail), `erros.ts` (`ErroGoogle` por tipo), `redacao.ts` (única saída de log, tokens ocultados), `simulado.ts` e `simulado-dados.ts` (Google em memória, com cenários para os testes) |
| Avaliações | `src/reviews/` | Da 02-03: `gravacao.ts` (gravação em lote, sem duplicar, limite de 90 dias, situação de uma nova) e `importacao.ts` (importação inicial página por página, retomável da página guardada, chamada com `after` em `app/estabelecimentos/novo/acoes.ts`; diferença e hora da última atualização); da 02-04: `recepcao.ts` (rodada que começa por quem foi tentado há mais tempo, com importação continuada com limite de páginas), `trava.ts` (trava com vencimento por estabelecimento, `lendo_ate`, usada pela recepção, pela importação depois do registro e pela publicação) e `agendador.ts` (segredo do agendador); da 03-03: `publicacao.ts` (publica as respostas geradas de um estabelecimento: troca o nome, confere no Google se já há resposta, não publica duas vezes) |
| IA | `src/ai/` | Da 03-02: `modelo.ts` (contrato `ModeloDeIA`), `escolher.ts` (`modeloDeIA()`: Claude ou simulado, por `MESA10_IA` e `ANTHROPIC_API_KEY`), `anthropic.ts` (SDK `@anthropic-ai/sdk`), `simulado.ts` (modelo em memória para os testes), `configuracao.ts` (modelo, teto, preços, só estrelas, tempo limite), `pedido.ts` (pedido só com texto, estrelas e tom), `conferencia.ts` (saída aceita ou reprovada), `geracao.ts` (fila de pendentes com novas tentativas), `custo.ts` e `uso.ts` (custo dos tokens e uso do mês no fuso de São Paulo), `registro.ts` (log e alerta, sem dado pessoal); da 03-03: `nome.ts` (troca de `[nome]`) e `rodada.ts` (geração e publicação numa rodada); da 03-04: `teto.ts` (reserva, acerto e avisos do teto mensal) |
| Tarefas agendadas | `app/api/cron/` | Da 02-04: `app/api/cron/recepcao/route.ts` (recepção periódica, só com `Authorization: Bearer <CRON_SECRET>`); da 03-02 e 03-03, a mesma rota roda depois a rodada de respostas |
| Métricas | `src/metrics/` | Da 04-01: `periodo.ts` (recortes fixos e personalizado, no fuso de São Paulo, recusa acima de 90 dias) e `metricas.ts` (`calcularMetricas`, com `exigirAcesso`); da 04-02: `aumentos.ts` (`encontrarAumentos` e `calcularAumentos`, regra em `REGRA_DE_AUMENTO`); a migração `0010` troca o índice de avaliações por data por um que serve à consulta de 90 dias |
| Convites | `src/invites/` | Da 05-01: `regras.ts` (código do convite e validade de 7 dias), `convites.ts` (enviar, reenviar e listar, só *root*) e `aceite.ts` (aceita só com o mesmo e-mail, uma vez só); o `proxy.ts` deixa `/convites/aceitar` abrir sem sessão |
| Acesso | `src/access/` | `src/access/exigirAcesso.ts`: função única de autorização por papel |
| Verificação automática | `.github/workflows/` | `.github/workflows/verificacao.yml`: lint, formato, tipos e testes (com PostgreSQL de serviço) em todo push e PR |
| Configuração | raiz | `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `vitest.config.ts`, `playwright.config.ts`, `.gitattributes`, `.gitignore`, `.env.example` |

<!-- blueprint:planned -->
## Planejado

| Área | Caminho | O que existirá | Tarefa |
|---|---|---|---|
| Tarefas agendadas | `app/api/cron/` | Rota da retenção; o agendamento depende do plano (#42) | 05-02 |
| Autenticação | `src/auth/` | Exclusão de conta | 05-02 |
| Scripts | `scripts/` | `specs-para-issues.mjs`: gera e sincroniza as issues do GitHub a partir das specs; `project-mesa10.mjs`: leva as issues ao Project Mesa10 com Status, Data de registro e Type | já existe |
<!-- /blueprint:planned -->

## Migrações

Escolha da 01-01b: arquivos SQL puros e versionados em `db/migrations/` (`NNNN_nome.sql`), aplicados em ordem por um executor pequeno (`db/migrate.mjs`, biblioteca `pg`). Cada arquivo roda em uma transação e fica registrado na tabela `schema_migrations`. Motivo: sem ORM nem CLI extra, e o SQL puro pode ser copiado para `supabase/migrations/` ou aplicado pelo Supabase CLI quando o projeto existir (01-01d). Para criar uma migração, use o próximo número; não edite uma já aplicada.

## Convenções

- Os comandos estão em `AGENTS.md`. TypeScript estrito; formato pelo Prettier (documentos e `scripts/` ficam de fora).
- Cor, tamanho e fonte só por variáveis de `src/ui/tokens.css`; `tests/unit/ui-tokens.test.ts` recusa valores escritos à mão em CSS e estilos em linha. Peça nova é criada em `src/ui/` antes de ser usada numa tela.
- Não editar nem versionar os gerados: `node_modules/`, `.next/`, `next-env.d.ts`, `test-results/`, `playwright-report/`.
