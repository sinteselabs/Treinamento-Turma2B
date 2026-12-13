# Guia de operação do Mesa10

> **Em resumo:** este guia é para quem mantém o Mesa10 no dia a dia sem conhecer o código. Explica como rodar o sistema, quais variáveis de ambiente existem, como trocar cada segredo, como mudar o teto de IA e os tons de voz, o que fazer quando um estabelecimento desconecta, como receber alertas e como voltar à versão anterior. O que é de deploy (painéis da Vercel, do Supabase, do GitHub e do Google) está em `docs/deploy.md`; este guia aponta para lá em vez de repetir.

Data: 2026-12-13. Tarefa: 05-03 d (#30).

## Como o sistema funciona, em uma frase por peça

- **Aplicação:** um site Next.js publicado na Vercel, na região São Paulo.
- **Banco e entrada:** um projeto Supabase em São Paulo guarda os dados (PostgreSQL) e manda o link de entrada por e-mail (sem senha).
- **Google:** cada estabelecimento autoriza o Mesa10 a ler as avaliações e publicar respostas (OAuth).
- **IA:** o Claude Haiku 5.5, da Anthropic, escreve as respostas, dentro de um teto de custo mensal.
- **Tarefas agendadas:** a cada 15 minutos o Supabase chama a recepção de avaliações e a rodada de respostas; uma vez por dia a Vercel chama a limpeza dos dados com mais de 90 dias.

## Como rodar

### Na sua máquina

Precisa de Node 22.12+ (ou 24) e Docker. Os comandos estão na tabela de `AGENTS.md`; o caminho mais curto:

1. `npm ci` e `npx playwright install chromium` (uma vez).
2. Copie `.env.example` para `.env.local`. Sem preencher nada, o sistema usa versões simuladas da entrada, do Google e da IA, sem nenhuma conta real.
3. `npm run db:up` (sobe o PostgreSQL local), `npm run db:migrate` e, se quiser dados de exemplo, `npm run db:seed`.
4. `npm run dev` e abra http://localhost:3000. Com a entrada simulada, o link de entrada aparece em http://localhost:3000/dev/caixa-de-entrada; com o Google simulado, a tela de autorização aparece em `/dev/google/consentimento`.
5. `npm test` roda todos os testes. `npm run db:down` desliga o banco local.

### Em produção

Produção só recebe código da branch `main` que passou na Verificação automática: o workflow "Deploy de produção" (`.github/workflows/deploy-producao.yml`) confere as variáveis com `scripts/verificar-producao.mjs`, aplica as migrações no banco e publica. Ninguém publica à mão. A preparação dos projetos (Vercel, Supabase, GitHub, Google) e o passo a passo estão em `docs/deploy.md`.

**Só planos gratuitos (D-020):** o Supabase Free não faz backup automático. O backup é uma rotina semanal da equipe, com `pg_dump`, cópia cifrada e no máximo 4 semanas guardadas (`docs/deploy.md`, "Backup do banco").

## Variáveis de ambiente

Em produção, cadastre em Vercel > Project Settings > Environment Variables, ambiente Production. Na sua máquina, em `.env.local`. A explicação de cada uma, com os comandos para gerar valores, está em `.env.example`; a tabela por ambiente (local, teste e produção) está em `docs/deploy.md`.

| Variável | Para quê | Em produção |
|---|---|---|
| `DATABASE_URL` | conexão com o banco | **obrigatória** |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | entrada por link no e-mail (Supabase Auth); a chave pública, nunca a de serviço | **obrigatórias** |
| `MESA10_CHAVE_CREDENCIAL` | chave que cifra as autorizações do Google guardadas no banco | **obrigatória** |
| `MESA10_CHAVE_CREDENCIAL_ID` | nome (kid) da chave acima; vazio vale `k1` | recomendada; muda a cada troca de chave |
| `MESA10_CHAVES_ANTERIORES` | chaves antigas, só durante uma troca | só durante a troca |
| `CRON_SECRET` | senha das tarefas agendadas | **obrigatória** (igual à do Vault do Supabase) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | cliente OAuth do Mesa10 no Google Cloud | **obrigatórias** |
| `ANTHROPIC_API_KEY` | chave da API da IA | **obrigatória** |
| `MESA10_IA_TETO_MENSAL_USD` | teto de gasto com IA por mês, em dólares; vazio vale 20, o teto confirmado pelo cliente | deixe vazia ou ajuste com o cliente |
| `MESA10_IA_PRECO_ENTRADA_USD`, `MESA10_IA_PRECO_SAIDA_USD` | preço por milhão de tokens; vazios valem 0.10 e 0.50 | confira a tabela da Anthropic |
| `MESA10_IA_MODELO` | modelo da IA; vazio vale `claude-haiku-5-5` | deixe vazia |
| `MESA10_IA_SO_ESTRELAS` | avaliação só com estrelas: `ignorar` (padrão, sem comentário não tem resposta) ou `responder` | deixe vazia (decisão do cliente, ponto 11) |
| `MESA10_IA_TEMPO_LIMITE_MS` | espera máxima pela IA; vazio vale 20000 | deixe vazia |
| `MESA10_ALERTA_WEBHOOK` | canal de chat que recebe os alertas | opcional, recomendada |
| `MESA10_AUTH` | força a entrada simulada (`simulado`) ou a do Supabase | vazia; **nunca** `simulado`, nem no preview |
| `MESA10_GOOGLE`, `MESA10_IA` | forçam a versão simulada (`simulado`) ou a real | vazias; **nunca** `simulado` |
| `GOOGLE_CONTRATO_REAL`, `GOOGLE_TESTE_RENOVACAO` | só para o teste manual contra o Google | **nunca** em produção |

A Vercel define sozinha `VERCEL_ENV=production`. Com ela, ao subir, o servidor confere as obrigatórias e os seletores `simulado` e escreve no log uma linha `[mesa10:alerta] produção: <variável> não está definida` (ou `...=simulado não pode ser usado na Vercel`) por problema, sem mostrar valores e sem derrubar o site. No preview (`VERCEL_ENV=preview`) só `MESA10_AUTH=simulado` gera esse alerta, e a entrada simulada é recusada. O workflow de deploy faz a mesma conferência antes de publicar e para quando há problema.

Duas coisas para não estranhar:

- **Alerta a cada subida.** Com o webhook configurado, um problema de configuração de produção gera um alerta no canal **toda vez que o servidor sobe** (a Vercel liga servidores novos sob demanda, então pode ser várias vezes por hora). Corrija a variável e refaça o deploy; o alerta para.
- **Variáveis "Sensitive".** Pode marcar as chaves como "Sensitive" na Vercel. O `vercel pull` do workflow as recebe vazias, e a conferência do workflow aceita a variável que existe mesmo vazia; o valor de verdade só é conferido pelo servidor ao subir (o alerta acima). Uma variável Sensitive cadastrada com valor em branco passa no workflow e só aparece como alerta depois do deploy.

Mudou uma variável na Vercel? Ela só vale depois de um novo deploy: no GitHub, rode à mão Actions > Deploy de produção > Run workflow (na `main`). Assim a conferência das variáveis roda antes de publicar.

## Como trocar cada segredo

Regra geral: gere o valor novo, cadastre na Vercel (ambiente Production), publique com o workflow (Actions > Deploy de produção > Run workflow) e só então desative o valor antigo no serviço de origem. Nunca grave um segredo no repositório, num ticket ou no chat. Se um segredo vazou, troque na hora e anote em `.blueprint/journal/`.

### Chave de cifra das autorizações do Google (`MESA10_CHAVE_CREDENCIAL`)

O passo a passo completo está em `docs/architecture.md`, "Chave da credencial e rotação" (D-010). Em resumo:

1. Gere a chave nova com o comando de `.env.example` e escolha um kid novo, nunca usado (se o atual é `k1`, use `k2`).
2. Na Vercel, acrescente a chave atual a `MESA10_CHAVES_ANTERIORES` no formato `k1:<chave atual>`; troque `MESA10_CHAVE_CREDENCIAL` pela nova e `MESA10_CHAVE_CREDENCIAL_ID` pelo kid novo. Publique.
3. A partir daí, o que for gravado usa a chave nova, e o que já estava gravado continua sendo aberto pela antiga. **Não tire a chave antiga** de `MESA10_CHAVES_ANTERIORES` antes de todas as autorizações terem sido gravadas de novo com a nova (passo 4 de `docs/architecture.md`): sem ela, os estabelecimentos deixam de funcionar e precisam reconectar.
4. O passo de gravar de novo ainda não tem um comando pronto: peça a quem desenvolve, ou deixe a chave antiga na lista. Para conferir, no SQL Editor do Supabase, `select count(*) from credenciais_google where segredo_cifrado like 'v1.k1.%'` deve dar 0 antes de aposentar a `k1`.

Se a chave vazou, além da troca, trate como vazamento das autorizações do Google: peça a cada *root* que reconecte o estabelecimento (seção "Quando um estabelecimento desconecta").

### Senha do agendador (`CRON_SECRET`)

Ela fica em dois lugares, que precisam ser iguais: na Vercel e no Vault do Supabase.

1. Gere a nova com o comando de `.env.example` (pelo menos 16 caracteres).
2. Troque na Vercel e publique.
3. Logo depois, no SQL Editor do Supabase de produção: `select id, name from vault.secrets` para achar o id de `mesa10_cron_secret` e `select vault.update_secret('<id>', '<nova senha>')`.
4. Depois de 15 minutos, confira com as consultas do fim de `db/supabase/agendar-recepcao.sql`: a resposta deve ser 200. Um 401 quer dizer que as duas estão diferentes.

Entre o passo 2 e o 3, uma rodada da recepção pode ser recusada; a seguinte recupera as avaliações. A limpeza diária da Vercel usa a mesma senha e pega a nova sozinha.

### Supabase

- **Chave pública (`SUPABASE_PUBLISHABLE_KEY`):** em Project Settings > API Keys, crie uma chave publishable nova, troque na Vercel, publique e apague a antiga.
- **Senha do banco (`DATABASE_URL`):** em Database > Settings, redefina a senha. As conexões com a senha antiga caem na hora, então faça num horário calmo. Atualize `DATABASE_URL` na Vercel **e** o segredo `DATABASE_URL_PRODUCAO` no GitHub (Settings > Environments > `producao`) e publique.

### Google (`GOOGLE_CLIENT_SECRET`)

No Google Cloud do projeto do Mesa10, em APIs & Services > Credentials, abra o cliente OAuth, acrescente um segredo novo, troque na Vercel, publique e só então desative o antigo. O `GOOGLE_CLIENT_ID` não muda, e as autorizações dos estabelecimentos continuam valendo.

### Anthropic (`ANTHROPIC_API_KEY`)

No Console da Anthropic, em API Keys, crie uma chave nova, troque na Vercel, publique e desative a antiga. Aproveite para conferir o limite de gasto da conta, que protege mesmo se o teto do Mesa10 falhar.

### Outros

- **Webhook de alertas (`MESA10_ALERTA_WEBHOOK`):** gere uma URL nova no Slack, Discord ou Google Chat, troque na Vercel, publique e apague a antiga na ferramenta de chat.
- **Segredos do workflow de deploy (`VERCEL_TOKEN` e os outros):** no GitHub, Settings > Environments > `producao`. A origem de cada um está em `docs/deploy.md`, "Segredos do GitHub para o deploy". O `VERCEL_TOKEN` tem validade: anote quando vence.

## Teto de IA e preços

O Mesa10 soma o custo de cada resposta no mês (no fuso de São Paulo) e nunca passa do teto.

- **Mudar o teto:** troque `MESA10_IA_TETO_MENSAL_USD` na Vercel (em dólares, por exemplo `80`) e publique. Vazio vale 20, o teto confirmado pelo cliente.
- **Mudar os preços:** quando a Anthropic mudar a tabela, troque `MESA10_IA_PRECO_ENTRADA_USD` e `MESA10_IA_PRECO_SAIDA_USD` (dólares por milhão de tokens) e publique. Preço errado faz o Mesa10 calcular o custo errado e parar cedo ou tarde demais.
- **Avisos:** com 80% do teto usado, a equipe recebe o alerta "uso de IA chegou a 80% do teto do mês"; no teto, "teto de IA atingido: respostas pausadas até a virada do mês". Cada um vem uma vez por mês.
- **Pausa:** atingido o teto, nenhuma resposta nova é escrita até o dia 1 do mês seguinte. As avaliações esperam na fila e as respostas já escritas continuam sendo publicadas.
- **Tirar a pausa no meio do mês:** aumentar o teto não basta. Depois de publicar o teto novo, rode no SQL Editor `update uso_ia set aviso_teto_em = null where mes = '<AAAA-MM-01>'` com o primeiro dia do mês atual (por exemplo `'2026-12-01'`). A próxima rodada volta a responder.
- **Quanto já foi gasto:** `select mes, custo, chamadas from uso_ia order by mes desc limit 3`.

## Tons de voz

Os tons ficam na tabela `tons_de_voz` do banco: cada um tem um nome (o que o *root* vê na tela Tom da IA) e uma instrução (o que a IA recebe). Um deles é o padrão, dado a todo estabelecimento novo; sem um tom padrão, o registro de estabelecimento falha. Os tons de hoje, definidos pelo cliente (ponto 10), são "Formal" (padrão) e "Descontraído", da migração `db/migrations/0012_tons_de_voz_do_cliente.sql`. O *root* escolhe o que combina com o perfil do estabelecimento.

Para mudar, **nunca edite uma migração já aplicada** (o banco não a roda de novo, e o histórico deixa de bater). Crie a próxima migração, com o próximo número livre em `db/migrations/` (por exemplo `0013_novo_tom.sql`), e mande pela `main` num PR; o deploy a aplica no banco de produção. Exemplos do que vai nela:

- **Trocar nome ou instrução de um tom:** `update tons_de_voz set nome = 'Formal', instrucao = '<texto para a IA>' where id = '00000000-0000-4000-8000-000000000003';` Os estabelecimentos que usam esse tom passam a usar o texto novo na próxima resposta.
- **Criar um tom:** `insert into tons_de_voz (id, nome, instrucao, padrao) values (gen_random_uuid(), '<nome>', '<instrução>', false);`
- **Mudar o padrão:** primeiro tire o atual, depois marque o novo, nessa ordem e na mesma migração (só um pode ser padrão): `update tons_de_voz set padrao = false where padrao;` e `update tons_de_voz set padrao = true where id = '<id do novo>';` Os estabelecimentos já registrados mantêm o tom que têm.
- **Apagar um tom:** só funciona se nenhum estabelecimento o usa. Antes, mude esses estabelecimentos para outro tom, na mesma migração.

Antes de mandar, rode a migração no banco local (`npm run db:migrate`) e `npm test`. A instrução vai à IA a cada resposta: texto curto e claro; não ponha nela dado de cliente.

## Quando um estabelecimento desconecta

Se o dono tira o acesso do Mesa10 na conta Google, troca a senha de um jeito que derruba as autorizações, ou o Google recusa a autorização por outro motivo, a recepção marca o estabelecimento como **desconectado** (spec 02-04, #12). A partir daí:

- as avaliações novas desse estabelecimento não chegam, e ele não recebe respostas; os outros seguem normais;
- o *root* vê no Painel o aviso "O Google recusou o acesso a <nome>: as avaliações novas não chegam até você reconectar", com o link "Reconectar <nome>". Os convidados não veem o aviso;
- não há alerta para a equipe: é uma situação normal, que o próprio *root* resolve.

**O que fazer:** o *root* clica em "Reconectar <nome>" (ou abre `/estabelecimentos/novo?reconectar=<id>`), autoriza de novo no Google, com a mesma conta, e escolhe o mesmo perfil. O estabelecimento volta a `conectado`, e a rodada seguinte (em até 15 minutos) busca as avaliações que chegaram enquanto estava desconectado, dentro do limite de 90 dias. Escolher outro perfil é recusado. Só o *root* pode reconectar; um convidado precisa pedir a ele.

**Para a equipe ver quem está desconectado:** no SQL Editor, `select id, nome from estabelecimentos where situacao = 'desconectado'`. Se muitos desconectam ao mesmo tempo, o problema provavelmente é do lado do Mesa10 (cliente OAuth no Google Cloud, `GOOGLE_CLIENT_SECRET` trocado sem publicar, acesso à API suspenso): confira antes de pedir que todos reconectem.

## Monitor de disponibilidade e alertas

### Monitor de disponibilidade

A rota `GET <domínio>/api/saude` responde `200` com `{"situacao":"ok"}` quando o site e o banco estão no ar, e `503` com `{"situacao":"falha"}` quando o banco não responde em 2 segundos. É pública e não mostra nenhum dado.

Configure um serviço externo de monitoramento (por exemplo UptimeRobot ou Better Stack, que têm faixa gratuita; a escolha e um eventual custo são do cliente):

1. Monitor do tipo HTTP(S) para `https://<dominio-de-producao>/api/saude`, a cada 5 minutos, esperando o código 200.
2. Avisos por e-mail para a equipe e, se quiser, para o mesmo canal de chat dos alertas.
3. Peça para avisar só depois de 2 falhas seguidas, para não acordar ninguém por uma oscilação.

### Alertas da equipe

Quando algo quebra, o Mesa10 escreve uma linha `[mesa10:alerta]` no log, sem nenhum dado pessoal: a recepção de avaliações, a rodada de respostas ou a limpeza diária falhou, a IA chegou a 80% ou ao teto do mês, ou falta configuração de produção.

- **Ver nos logs:** Vercel > projeto > Logs, buscando `[mesa10:alerta]`. A Vercel guarda os logs por pouco tempo; para histórico longo, configure um Log Drain (pago).
- **Receber no chat:** crie um webhook de entrada no Slack, no Google Chat ou no Discord (neste, use a URL terminada em `/slack`), cadastre a URL em `MESA10_ALERTA_WEBHOOK` na Vercel e publique. Cada alerta vira uma mensagem no canal. Se o canal não recebe, o log mostra o motivo do envio que falhou.
- **Lembrete:** com o webhook ligado, um problema de configuração de produção avisa a cada subida do servidor (seção "Variáveis de ambiente").

Ao receber um alerta de falha da recepção ou das respostas, veja o log da Vercel logo antes da linha do alerta e o `/api/saude`. Uma falha isolada costuma se resolver na rodada seguinte; repetidas pedem quem desenvolve.

## Como voltar à versão anterior

Pelo painel da Vercel (Instant Rollback) ou pela linha de comando, em segundos. O passo a passo, incluindo o que fazer com uma migração já aplicada e como voltar a publicar depois, está em `docs/deploy.md`, "Como voltar à versão anterior".

## Limites conhecidos

- **Google real ainda não testado (T-001, bloqueado).** O fluxo inteiro foi testado contra o Google simulado. O teste com uma conta Google real aguarda a aprovação de acesso à Business Profile API. Quando sair, siga `docs/deploy.md`, "Google real", e anote o resultado em T-001 (`docs/test-plan.md`).
- **Dois locais em contas Business diferentes, autorizados pelo mesmo usuário Google.** Ao excluir um estabelecimento, o Mesa10 só revoga a autorização no Google se nenhum outro estabelecimento usa a mesma conta Google, e reconhece a conta pelo começo do identificador do perfil (D-016). Se uma mesma pessoa autorizou dois locais que estão em contas Business diferentes, o Mesa10 os vê como contas distintas e, ao excluir um, a revogação pode desconectar o outro (o *root* do outro verá o aviso e precisará reconectar). A alternativa, para uma entrega futura, é guardar o id da conta Google em `estabelecimentos` no momento da autorização.
- **Backup manual:** no plano gratuito do Supabase, o backup depende da rotina semanal da equipe (seção "Em produção"). Uma semana esquecida é uma semana sem cópia.
- **Plano Hobby da Vercel:** confira nos termos da Vercel se o uso pelo cliente é permitido no plano gratuito; o Cron só roda uma vez por dia (por isso a recepção usa o `pg_cron`, D-018).
- **Troca da chave de cifra sem comando pronto** para gravar de novo as autorizações (seção "Como trocar cada segredo").
- **E-mail de entrada:** o envio embutido do Supabase serve só para testes; antes de abrir aos clientes, configure um SMTP próprio na faixa gratuita de um serviço de envio (`docs/deploy.md`, "Limite de e-mails").
- **Leitor de tela real:** a revisão automática de acessibilidade cobre todas as telas, mas a conferência com NVDA e VoiceOver ainda precisa ser feita por uma pessoa (`docs/acessibilidade.md`).
- **Valores do cliente** (confirmados em 2026-12-13): teto de IA de US$ 20 por mês, avaliações só com estrelas sem resposta (`ignorar`) e os tons Formal e Descontraído.
