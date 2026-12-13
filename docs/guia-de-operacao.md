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

**Pendente, decisão do cliente:** produção precisa do backup do banco ligado, e no Supabase isso exige o plano Pro (US$ 25 por mês mais computação). Até essa contratação, o banco de produção não tem backup automático (`docs/deploy.md`, "Backup do banco").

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
| `MESA10_IA_TETO_MENSAL_USD` | teto de gasto com IA por mês, em dólares; vazio vale 50 | combine com o cliente |
| `MESA10_IA_PRECO_ENTRADA_USD`, `MESA10_IA_PRECO_SAIDA_USD` | preço por milhão de tokens; vazios valem 0.10 e 0.50 | confira a tabela da Anthropic |
| `MESA10_IA_MODELO` | modelo da IA; vazio vale `claude-haiku-5-5` | deixe vazia |
| `MESA10_IA_SO_ESTRELAS` | avaliação só com estrelas: `responder` (padrão) ou `ignorar` | combine com o cliente |
| `MESA10_IA_TEMPO_LIMITE_MS` | espera máxima pela IA; vazio vale 20000 | deixe vazia |
| `MESA10_ALERTA_WEBHOOK` | canal de chat que recebe os alertas | opcional, recomendada |
| `MESA10_AUTH`, `MESA10_GOOGLE`, `MESA10_IA` | forçam a versão simulada (`simulado`) ou a real | vazias; **nunca** `simulado` |
| `GOOGLE_CONTRATO_REAL`, `GOOGLE_TESTE_RENOVACAO` | só para o teste manual contra o Google | **nunca** em produção |

A Vercel define sozinha `VERCEL_ENV=production`. Com ela, ao subir, o servidor confere as obrigatórias e os seletores `simulado` e escreve no log uma linha `[mesa10:alerta] produção: <variável> não está definida` (ou `...=simulado não pode ser usado em produção`) por problema, sem mostrar valores e sem derrubar o site. O workflow de deploy faz a mesma conferência antes de publicar e para quando há problema.

Duas coisas para não estranhar:

- **Alerta a cada subida.** Com o webhook configurado, um problema de configuração de produção gera um alerta no canal **toda vez que o servidor sobe** (a Vercel liga servidores novos sob demanda, então pode ser várias vezes por hora). Corrija a variável e refaça o deploy; o alerta para.
- **Variáveis "Sensitive".** Pode marcar as chaves como "Sensitive" na Vercel. O `vercel pull` do workflow as recebe vazias, e a conferência do workflow aceita a variável que existe mesmo vazia; o valor de verdade só é conferido pelo servidor ao subir (o alerta acima). Uma variável Sensitive cadastrada com valor em branco passa no workflow e só aparece como alerta depois do deploy.

Mudou uma variável na Vercel? Ela só vale depois de um novo deploy: no GitHub, rode à mão Actions > Deploy de produção > Run workflow (na `main`). Assim a conferência das variáveis roda antes de publicar.

## Como trocar cada segredo

Regra geral: gere o valor novo, cadastre na Vercel (ambiente Production), publique com o workflow (Actions > Deploy de produção > Run workflow) e só então desative o valor antigo no serviço de origem. Nunca grave um segredo no repositório, num ticket ou no chat. Se um segredo vazou, troque na hora e anote em `.blueprint/journal/`.

### Chave de cifra das autorizações do Google (`MESA10_CHAVE_CREDENCIAL`)

O passo a passo completo está em `docs/architecture.md`, "Cifra da credencial" (D-010). Em resumo:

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

- **Mudar o teto:** troque `MESA10_IA_TETO_MENSAL_USD` na Vercel (em dólares, por exemplo `80`) e publique. Vazio vale 50, um valor provisório até o cliente decidir.
- **Mudar os preços:** quando a Anthropic mudar a tabela, troque `MESA10_IA_PRECO_ENTRADA_USD` e `MESA10_IA_PRECO_SAIDA_USD` (dólares por milhão de tokens) e publique. Preço errado faz o Mesa10 calcular o custo errado e parar cedo ou tarde demais.
- **Avisos:** com 80% do teto usado, a equipe recebe o alerta "uso de IA chegou a 80% do teto do mês"; no teto, "teto de IA atingido: respostas pausadas até a virada do mês". Cada um vem uma vez por mês.
- **Pausa:** atingido o teto, nenhuma resposta nova é escrita até o dia 1 do mês seguinte. As avaliações esperam na fila e as respostas já escritas continuam sendo publicadas.
- **Tirar a pausa no meio do mês:** aumentar o teto não basta. Depois de publicar o teto novo, rode no SQL Editor `update uso_ia set aviso_teto_em = null where mes = '<AAAA-MM-01>'` com o primeiro dia do mês atual (por exemplo `'2026-12-01'`). A próxima rodada volta a responder.
- **Quanto já foi gasto:** `select mes, custo, chamadas from uso_ia order by mes desc limit 3`.
