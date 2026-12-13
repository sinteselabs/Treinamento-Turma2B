# Deploy do Mesa10 na Vercel e no Supabase

> **Em resumo:** o código e a configuração do deploy estão no repositório (05-03a, #27 e #42). Produção só recebe um commit da `main` que passou na Verificação, pelo workflow `.github/workflows/deploy-producao.yml`. Este guia lista o que só a pessoa responsável pode fazer nos painéis da Vercel, do Supabase, do GitHub e do Google, e como voltar à versão anterior. O monitoramento e os alertas estão em `docs/guia-de-operacao.md`.

## Ambientes

| Ambiente | Aplicação | Banco e autenticação | Como chega lá |
|---|---|---|---|
| Local | `npm run dev` na máquina de quem desenvolve | PostgreSQL do `compose.yaml` (porta 15432); autenticação, Google e IA simulados | à mão |
| Teste | Pré-visualização da Vercel, uma por PR (região `gru1`, São Paulo) | Um projeto Supabase de teste, separado do de produção | a integração Git da Vercel publica cada push de PR |
| Produção | Vercel, região `gru1` (São Paulo, D-003) | Projeto Supabase de produção em `sa-east-1` (São Paulo, D-003) | só pelo workflow "Deploy de produção", depois da Verificação verde na `main` |

O `vercel.json` desliga o deploy automático da branch `main` pela integração Git (`git.deploymentEnabled.main: false`); as pré-visualizações dos PRs continuam. O mesmo arquivo põe as funções na região São Paulo (`"regions": ["gru1"]`), perto do banco.

## Variáveis por ambiente

Cadastre em Vercel > Project Settings > Environment Variables, marcando o ambiente certo (Preview para teste, Production para produção). Nunca grave valores no repositório; a descrição de cada variável está em `.env.example`.

| Variável | Local | Teste (Preview) | Produção |
|---|---|---|---|
| `DATABASE_URL` | banco do compose | Supabase de teste | Supabase de produção (obrigatória) |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | vazias (simulado) | Supabase de teste | Supabase de produção (obrigatórias) |
| `MESA10_CHAVE_CREDENCIAL`, `MESA10_CHAVE_CREDENCIAL_ID` | uma chave local | uma chave só do teste | uma chave só de produção (a chave é obrigatória) |
| `MESA10_CHAVES_ANTERIORES` | vazia | só depois de trocar a chave | só depois de trocar a chave (D-010) |
| `CRON_SECRET` | qualquer, 16+ caracteres | um segredo só do teste | um segredo só de produção (obrigatória) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | vazias (simulado) | cliente OAuth de teste, quando houver | cliente OAuth do Mesa10 (obrigatórias) |
| `ANTHROPIC_API_KEY` | vazia (simulado) | uma chave com limite baixo | a chave de produção (obrigatória) |
| `MESA10_IA_*` | padrões | padrões | teto e preços combinados com o cliente |
| `MESA10_AUTH`, `MESA10_GOOGLE`, `MESA10_IA` | `simulado` se quiser | vazias, ou `simulado` enquanto o Google real não sai | vazias ou `supabase`/`real` |

**Nunca defina em produção:** `MESA10_AUTH=simulado` (abriria `/dev/caixa-de-entrada`, onde qualquer um lê os links de entrada), `MESA10_GOOGLE=simulado`, `MESA10_IA=simulado`, nem `GOOGLE_CONTRATO_REAL` ou `GOOGLE_TESTE_RENOVACAO`, que são só do teste de contrato manual.

A Vercel define sozinha `VERCEL_ENV=production` em produção. Com ela, o servidor confere as variáveis ao subir (`instrumentation.ts` e `src/config/producao.ts`) e escreve no log uma linha `[mesa10:producao]` por variável obrigatória que falte ou por seletor `simulado`, sem mostrar valores e sem derrubar o processo. O workflow de deploy faz a mesma conferência antes de publicar e para quando há problema (`scripts/verificar-producao.mjs`). Pode-se marcar as chaves como "Sensitive" na Vercel: o `vercel pull` as traz vazias e a conferência do workflow aceita a variável presente; o valor de verdade é conferido pelo servidor ao subir.

## Supabase Auth

Em cada projeto Supabase (teste e produção), em Authentication:

1. **Sign In / Providers > Email:** ligado, sem senha obrigatória. O Mesa10 usa só o link de entrada (D-007).
2. **URL Configuration:** em Site URL, a origem do ambiente (por exemplo `https://<dominio-de-producao>`). Em Redirect URLs, acrescente `https://<dominio-de-producao>/auth/confirmar` (volta do link de entrada, spec 01-04) e `https://<dominio-de-producao>/convites/aceitar**` (link do convite, 05-01). No projeto de teste, use `https://*-<time>.vercel.app/**` para as pré-visualizações.
3. **Emails > Templates > Magic Link:** escreva o texto em português, por exemplo "Entre no Mesa10" e um botão para `{{ .ConfirmationURL }}`. O link volta para `/auth/confirmar`, que aceita `code` e `token_hash`. O link com `code` só funciona no mesmo navegador em que a pessoa pediu a entrada; escreva isso no e-mail.

### Limite de e-mails

O envio de e-mail embutido do Supabase é para testes: manda poucos e-mails por hora (o número aparece em Authentication > Rate Limits) e, sem SMTP próprio, só para endereços da equipe do projeto. Isso não serve para produção. Antes de abrir para os clientes, configure um SMTP próprio em Authentication > Emails > SMTP Settings (D-007, "A testar") e aumente o limite em Rate Limits. Os serviços de envio (Resend, Amazon SES, Brevo, Postmark) têm faixa gratuita ou custo de poucos dólares por mês para o volume do piloto; a escolha do serviço e o custo são decisão da pessoa usuária (passa por `docs/decisions.md`). O mesmo SMTP serve aos convites e aos avisos do teto de IA.

## Migrações

- Aplique com `npm run db:migrate` (lê `DATABASE_URL`). No deploy de produção, o workflow faz isso sozinho com o segredo `DATABASE_URL_PRODUCAO`, antes de publicar.
- Use a conexão direta ou o *session pooler* do Supabase (porta 5432), com `?sslmode=require`; o *transaction pooler* (porta 6543) não segura a trava de aconselhamento da migração.
- Depois do primeiro `db:migrate` no Supabase de produção, nunca edite uma migração já aplicada: crie a próxima (`NNNN_nome.sql`). A tabela `schema_migrations` guarda o que já rodou.
- Como a migração roda antes do código novo entrar no ar, ela precisa funcionar com a versão anterior do app: acrescente colunas e tabelas antes, remova só numa entrega seguinte.
- Os arquivos de `db/supabase/` não são migrações: rodam à mão, uma vez por ambiente, no SQL Editor (são as extensões que o PostgreSQL local não tem).

## Backup do banco

- O plano Free do Supabase não faz backup automático e pausa o projeto parado há 7 dias (`docs/research.md`). Produção precisa do plano Pro (US$ 25 por mês mais computação, D-003), que faz backup diário e guarda os últimos 7 dias; a restauração é por Database > Backups.
- A recuperação para um momento exato (*Point in Time Recovery*) é um adicional pago; só vale a pena se o cliente pedir perder menos de um dia de dados.
- Depois de criar o projeto, confira em Database > Backups que aparece o backup do dia e anote em T-003. Os backups guardam cópias de avaliações já apagadas pela retenção (`docs/data-classification.md`); o prazo deles faz parte da revisão jurídica de D-005.
- Antes de uma migração arriscada, faça uma cópia à mão: `pg_dump "$DATABASE_URL" -Fc -f antes-da-migracao.dump` (guarde fora do repositório e apague depois).
