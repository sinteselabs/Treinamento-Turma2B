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
| `DATABASE_URL` | banco do compose | Supabase de teste, com `?sslmode=require&uselibpqcompat=true` | Supabase de produção, com `?sslmode=require&uselibpqcompat=true` (obrigatória; seção "Migrações") |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | vazias (simulado) | Supabase de teste | Supabase de produção (obrigatórias) |
| `MESA10_CHAVE_CREDENCIAL`, `MESA10_CHAVE_CREDENCIAL_ID` | uma chave local | uma chave só do teste | uma chave só de produção (a chave é obrigatória) |
| `MESA10_CHAVES_ANTERIORES` | vazia | só depois de trocar a chave | só depois de trocar a chave (D-010) |
| `CRON_SECRET` | qualquer, 16+ caracteres | um segredo só do teste | um segredo só de produção (obrigatória) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | vazias (simulado) | cliente OAuth de teste, quando houver | cliente OAuth do Mesa10 (obrigatórias) |
| `ANTHROPIC_API_KEY` | vazia (simulado) | uma chave com limite baixo | a chave de produção (obrigatória) |
| `MESA10_IA_*` | padrões | padrões | teto e preços combinados com o cliente |
| `MESA10_AUTH` | `simulado` se quiser | vazia ou `supabase`; **nunca** `simulado` | vazia ou `supabase`; **nunca** `simulado` |
| `MESA10_GOOGLE`, `MESA10_IA` | `simulado` se quiser | vazias, ou `simulado` enquanto o Google real não sai | vazias ou `real` |

**Nunca defina em teste (Preview) nem em produção:** `MESA10_AUTH=simulado` (abriria `/dev/caixa-de-entrada`, onde qualquer um com a URL lê os links de entrada; o app recusa com `VERCEL_ENV` `production` ou `preview`, #42). **Nunca defina em produção:** `MESA10_GOOGLE=simulado`, `MESA10_IA=simulado`, nem `GOOGLE_CONTRATO_REAL` ou `GOOGLE_TESTE_RENOVACAO`, que são só do teste de contrato manual.

A Vercel define sozinha `VERCEL_ENV=production` em produção. Com ela, o servidor confere as variáveis ao subir (`instrumentation.ts` e `src/config/producao.ts`) e escreve no log um alerta `[mesa10:alerta] produção: ...` por variável obrigatória que falte ou por seletor `simulado`, sem mostrar valores e sem derrubar o processo. O workflow de deploy faz a mesma conferência antes de publicar e para quando há problema (`scripts/verificar-producao.mjs`). Pode-se marcar as chaves como "Sensitive" na Vercel: o `vercel pull` as traz vazias e a conferência do workflow aceita a variável presente; o valor de verdade é conferido pelo servidor ao subir. Para conferir o ambiente de teste, use `vercel pull --environment=preview` e `node --experimental-strip-types scripts/verificar-producao.mjs --preview --env-file .vercel/.env.preview.local`: no preview, só a entrada simulada é recusada (#42).

## Supabase Auth

Em cada projeto Supabase (teste e produção), em Authentication:

1. **Sign In / Providers > Email:** ligado, sem senha obrigatória. O Mesa10 usa só o link de entrada (D-007).
2. **URL Configuration:** em Site URL, a origem do ambiente (por exemplo `https://<dominio-de-producao>`). Em Redirect URLs, acrescente `https://<dominio-de-producao>/auth/confirmar` (volta do link de entrada, spec 01-04) e `https://<dominio-de-producao>/convites/aceitar**` (link do convite, 05-01). No projeto de teste, use `https://*-<time>.vercel.app/**` para as pré-visualizações.
3. **Emails > Templates > Magic Link:** escreva o texto em português, por exemplo "Entre no Mesa10" e um botão para `{{ .ConfirmationURL }}`. O link volta para `/auth/confirmar`, que aceita `code` e `token_hash`. O link com `code` só funciona no mesmo navegador em que a pessoa pediu a entrada; escreva isso no e-mail.

### Limite de e-mails

O envio de e-mail embutido do Supabase é para testes: manda poucos e-mails por hora (o número aparece em Authentication > Rate Limits) e, sem SMTP próprio, só para endereços da equipe do projeto. Isso não serve para produção. Antes de abrir para os clientes, configure um SMTP próprio em Authentication > Emails > SMTP Settings (D-007, "A testar") e aumente o limite em Rate Limits. Use a faixa gratuita de um serviço de envio (D-020), como Resend ou Brevo, com o domínio do Mesa10 verificado nele. O SMTP próprio funciona no plano Free, e ligado pelo painel o limite sobe de 2 para 30 e-mails por hora ([Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp)). Sem SMTP próprio, projetos Free criados depois de 3 de junho de 2026 também não podem mudar o modelo do e-mail de link. O mesmo SMTP serve aos convites e aos avisos do teto de IA.

## Migrações

- Aplique com `npm run db:migrate` (lê `DATABASE_URL`). No deploy de produção, o workflow faz isso sozinho com o segredo `DATABASE_URL_PRODUCAO`, antes de publicar.
- Use a conexão direta ou o *session pooler* do Supabase (porta 5432), com `?sslmode=require&uselibpqcompat=true`; o *transaction pooler* (porta 6543) não segura a trava de aconselhamento da migração.
- **Por que `uselibpqcompat=true`:** no `pg` 8 instalado, `sslmode=require` sozinho vira `verify-full` e confere o certificado contra as autoridades que o Node conhece. O certificado do Supabase é emitido pela CA do próprio Supabase, fora dessa lista, e a conexão falharia com `self-signed certificate in certificate chain` (a migração do deploy pararia e `/api/saude` responderia 503). Com `uselibpqcompat=true`, `require` volta ao sentido do PostgreSQL: conexão cifrada, sem conferir o certificado. Para conferir também o certificado, baixe a CA em Database Settings > SSL Configuration e use `sslmode=verify-full&sslrootcert=<arquivo>`, o que exige o arquivo na máquina que conecta. Confirme a conexão no primeiro deploy (#62).
- Depois do primeiro `db:migrate` no Supabase de produção, nunca edite uma migração já aplicada: crie a próxima (`NNNN_nome.sql`). A tabela `schema_migrations` guarda o que já rodou.
- Como a migração roda antes do código novo entrar no ar, ela precisa funcionar com a versão anterior do app: acrescente colunas e tabelas antes, remova só numa entrega seguinte.
- Os arquivos de `db/supabase/` não são migrações: rodam à mão, uma vez por ambiente, no SQL Editor (são as extensões que o PostgreSQL local não tem).

## Backup do banco

Produção usa só planos gratuitos (D-020). O plano Free do Supabase não faz backup automático ("We automatically back up all Pro, Team, and Enterprise Plan projects", [Supabase Backups](https://supabase.com/docs/guides/platform/backups)), e a própria Supabase recomenda que projetos Free exportem os dados com regularidade e guardem a cópia fora dela. Por isso o backup é uma rotina da equipe:

1. **Toda semana**, e antes de toda migração arriscada, numa máquina com as ferramentas do PostgreSQL (`pg_dump`) instaladas:
   `pg_dump "$URL_BACKUP" -Fc --no-owner -f mesa10-$(date +%F).dump`
   (`URL_BACKUP` é a conexão do *session pooler*, porta 5432, só com `?sslmode=require`: o `uselibpqcompat=true` do segredo de deploy só o `pg` do Node entende, e o `pg_dump` o recusa; no `pg_dump`, `require` já cifra sem conferir o certificado). A alternativa sem instalar o PostgreSQL é o Supabase CLI: `npx supabase db dump --db-url "$URL_BACKUP" -f mesa10-$(date +%F).sql`.
2. **Cifre antes de guardar**, porque o arquivo tem nomes de autores, textos de avaliações e e-mails de usuários: `gpg -c mesa10-AAAA-MM-DD.dump` e apague o arquivo em claro. Guarde o `.gpg` num drive da equipe com acesso restrito, nunca no repositório.
3. **Guarde no máximo as 4 últimas semanas** e apague as mais antigas: uma cópia antiga guarda avaliações que a retenção de 90 dias já apagou (D-005, `docs/data-classification.md`).
4. **Restaurar:** `pg_restore --clean --no-owner -d "$URL_BACKUP" mesa10-AAAA-MM-DD.dump`, depois de decifrar com `gpg -d`. Treine uma vez num projeto de teste e anote em T-003.

Pausa por inatividade: o Supabase Free pausa projetos sem atividade por 7 dias ([Project Pausing](https://supabase.com/docs/guides/platform/free-project-pausing)). Com a recepção chamando a aplicação a cada 15 minutos (D-018), o banco recebe consultas o tempo todo e não deve pausar. Se pausar, o aviso chega por e-mail e o projeto volta em Dashboard > projeto > "Resume project", com os dados.

## Agendar a recepção

A recepção de avaliações e a rodada de respostas rodam a cada 15 minutos pelo `pg_cron` do Supabase, que chama `GET <origem>/api/cron/recepcao` (D-018). A retenção diária fica no Cron da Vercel (`vercel.json`). Em cada projeto Supabase (teste e produção), uma vez:

1. Gere o `CRON_SECRET` do ambiente (comando em `.env.example`) e cadastre-o na Vercel, no ambiente certo.
2. No SQL Editor do Supabase, grave no Vault a origem e o mesmo segredo, como mostra o começo de `db/supabase/agendar-recepcao.sql` (`vault.create_secret`). O valor fica só no Vault, cifrado.
3. Rode `db/supabase/agendar-recepcao.sql` inteiro no SQL Editor. Ele liga `pg_cron` e `pg_net` e cria o agendamento `mesa10-recepcao`.
4. Confira depois de 15 minutos com as consultas do fim do arquivo: `cron.job_run_details` com `succeeded` e `net._http_response` com 200. Um 401 quer dizer que o segredo do Vault é diferente do `CRON_SECRET` da Vercel.
5. Para parar, rode o bloco "Desfazer" do mesmo arquivo (`cron.unschedule('mesa10-recepcao')`). Ao trocar o `CRON_SECRET`, atualize o Vault (`vault.update_secret`) logo depois de mudar na Vercel e refazer o deploy.

No ambiente de teste, aponte a origem para a URL fixa de uma pré-visualização ou deixe o agendamento desligado; as pré-visualizações mudam de endereço a cada push.

## Segredos do GitHub para o deploy

Em GitHub > Settings > Environments, crie o ambiente `producao` (o workflow o usa; pode exigir aprovação de uma pessoa antes de cada deploy) e cadastre nele:

| Segredo | De onde vem |
|---|---|
| `VERCEL_TOKEN` | Vercel > Account Settings > Tokens, com acesso só ao time do Mesa10 e validade definida |
| `VERCEL_ORG_ID` e `VERCEL_PROJECT_ID` | `.vercel/project.json`, gerado por `npx vercel link` na máquina de quem configura (o arquivo não vai ao repositório) |
| `DATABASE_URL_PRODUCAO` | Supabase de produção > Connect > *session pooler* (porta 5432), com `?sslmode=require&uselibpqcompat=true` (seção "Migrações") |

O workflow roda quando a Verificação termina verde num push da `main` deste repositório, ou à mão em Actions > Deploy de produção > Run workflow (só na `main`). Ele faz, nesta ordem: `npm ci`, `vercel pull` da configuração de produção, a conferência das variáveis, `npm run db:migrate`, `vercel build --prod` e `vercel deploy --prebuilt --prod`. Se um passo falha, os seguintes não rodam e produção continua na versão anterior (exceto uma migração já aplicada; veja abaixo).

## Google real

Até a aprovação de acesso à Business Profile API (pedido no #56), produção não tem o Google funcionando de verdade: T-001 está registrado como bloqueio em `docs/test-plan.md`. Quando a aprovação sair:

1. No Google Cloud do projeto do Mesa10 (D-001), em APIs & Services > OAuth consent screen, publique a tela com nome, logotipo, política de privacidade e os escopos `openid` e `https://www.googleapis.com/auth/business.manage` (o `openid` traz só o id do usuário Google, D-019).
2. Em Credentials, no cliente OAuth "Web application", acrescente a URL de retorno `https://<dominio-de-producao>/google/retorno` (e a do ambiente de teste, se houver).
3. Cadastre `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` na Vercel (Production) e refaça o deploy.
4. Rode o teste de contrato manual da spec 02-01 com uma conta de teste e o fluxo de registro de ponta a ponta (UC-01) no ambiente de teste; anote o resultado em T-001.

## Como voltar à versão anterior

1. **Pelo painel:** Vercel > Deployments, escolha o último deploy de produção bom e use **Instant Rollback**. Leva segundos e não refaz o build.
2. **Pela linha de comando:** `npx vercel rollback <url-ou-id-do-deploy> --token=<token>` (ou `npx vercel rollback` para o anterior).
3. Depois do rollback, a Vercel deixa de pôr os deploys novos no domínio de produção até alguém promover um de novo. Corrija na `main` por um PR (reverter o commit com `git revert` é o caminho mais curto); quando o workflow publicar a correção, promova esse deploy no painel (Promote) ou com `npx vercel promote <url-do-deploy>`.
4. **Migração já aplicada:** o rollback volta só o código, não o banco. Como as migrações só acrescentam (seção "Migrações"), a versão anterior continua funcionando com o banco novo. Se uma migração estragou dados, não edite nem apague a migração: escreva uma nova que desfaça a mudança e mande pela `main`; em último caso, restaure o último `.dump` semanal (seção "Backup do banco"; o plano Free não tem backup automático, D-020), sabendo que se perde o que entrou depois dele.
5. Anote o que aconteceu em `.blueprint/journal/`.
