# Decisões

## D-001 · Acesso à Google Business Profile API por OAuth no projeto do Mesa10

- **Decisão:** Usar um projeto do Mesa10 no Google Cloud; cada dono autoriza seu acesso por OAuth 2.0.
- **Motivo:** Permite que uma plataforma SaaS atenda vários donos sem exigir que cada um obtenha aprovação própria da API.
- **Alternativas:** Cada dono trazer a própria credencial foi descartado porque exigiria aprovação individual e não cabe no produto de assinatura.
- **Decidido por:** Ivin · **Data:** 2026-11-20
- **Fontes:** `docs/research.md`, fontes do Google lidas em 2026-11-20.
- **Situação:** decided
- **A testar:** Aprovação do acesso à API, requisitos da tela OAuth e prazo efetivo de análise do Google.

## D-002 · Stack TypeScript com Next.js, PostgreSQL e tarefas agendadas

- **Decisão:** Usar TypeScript de ponta a ponta, Next.js para telas e API, PostgreSQL para dados e tarefas agendadas para consultar avaliações.
- **Motivo:** Uma linguagem atende interface e servidor, cabe no prazo de um mês e facilita a manutenção pelo cliente.
- **Alternativas:** Django e Laravel foram considerados; ficaram de fora por não haver indicação de domínio maior do squad e pela recomendação registrada na pesquisa.
- **Decidido por:** Ivin · **Data:** 2026-11-20
- **Fontes:** `docs/research.md` (comparação de conhecimento geral).
- **Situação:** decided
- **A testar:** Validar, no primeiro incremento, que a tarefa agendada suporta a consulta a cada 15 minutos.

## D-003 · Hospedagem na Vercel e no Supabase, em São Paulo

- **Decisão:** Hospedar a aplicação na Vercel e o PostgreSQL no Supabase, usando a região de São Paulo quando disponível.
- **Motivo:** Serviços gerenciados de baixo custo, estimados em R$ 265 a R$ 295 por mês, abaixo do teto de R$ 1.500 e com baixa carga operacional para o cliente.
- **Alternativas:** Google Cloud exigiria mais configuração e não teve o custo regional confirmado; servidor virtual brasileiro exigiria manutenção de infraestrutura.
- **Decidido por:** Ivin · **Data:** 2026-11-20
- **Fontes:** `docs/research.md`, preços da Vercel e do Supabase lidos em 2026-11-20.
- **Situação:** decided
- **A testar:** Confirmar os preços e a disponibilidade regional ao abrir as contas e acompanhar o gasto mensal.

## D-004 · Modelo Claude Haiku 5.5

- **Decisão:** Usar `claude-haiku-5-5` para gerar as respostas às avaliações.
- **Motivo:** O custo baixo atende ao teto de R$ 1.500 mensais e ao volume esperado de avaliações.
- **Alternativas:** Claude Sonnet 5.5 oferece maior capacidade, mas custa mais; foi descartado para a primeira versão.
- **Decidido por:** Ivin · **Data:** 2026-11-20
- **Fontes:** Anthropic, documentação e preços de Claude Haiku 5.5, lidos em 2026-11-20.
- **Situação:** decided
- **A testar:** Medir a qualidade das respostas e o consumo real de tokens no piloto.

## D-005 · Minimização e proteção de dados pessoais desde a concepção

- **Decisão:** Reter somente os dados necessários; apagar avaliações e respostas após 90 dias; não enviar nome ou e-mail à IA; aplicar controle de acesso por papel e proteger credenciais OAuth.
- **Motivo:** Atende ao critério de não enviar dados pessoais à IA e aos princípios de necessidade, segurança e prevenção da LGPD.
- **Alternativas:** Anonimizar todo texto de avaliação antes da IA pode eliminar contexto; enviar identificadores ao modelo contraria o critério do projeto.
- **Decidido por:** Ivin · **Data:** 2026-11-20
- **Fontes:** LGPD e guia de segurança da ANPD, lidos em 2026-11-20.
- **Situação:** decided
- **A testar:** Revisar base legal, privacidade, backups, atendimento a titulares e incidentes antes do lançamento.

## D-006 · Intermediador de pagamentos e assinaturas

- **Decisão:** Não implementar pagamentos nem escolher intermediador na primeira versão; a decisão fica para a próxima versão.
- **Motivo:** O escopo de pagamentos foi postergado por escolha do cliente.
- **Alternativas:** Asaas era a recomendação da pesquisa; Stripe foi alternativa pesquisada parcialmente.
- **Decidido por:** Ivin · **Data:** 2026-11-20
- **Fontes:** `docs/research.md`.
- **Situação:** open
- **A testar:** Definir modelo de assinatura, intermediador, custos e jornada de pagamento antes de iniciar a próxima versão.

## D-007 · Autenticação de usuários e envio de e-mail

- **Decisão:** Supabase Auth com link de entrada por e-mail, sem senha. O mesmo envio de e-mail serve para convites (05-01) e para o aviso do teto de IA (03-04).
- **Motivo:** já está no fornecedor de D-003, não guarda senha no sistema (D-005) e não acrescenta serviço novo à primeira versão.
- **Alternativas:** e-mail e senha pelo próprio Supabase Auth; entrar com a conta Google, que o dono já usa no OAuth de D-001, mas que exigiria conta Google também do convidado.
- **Decidido por:** Erick · **Data:** 2026-11-26
- **Fontes:** `docs/wireframes.md` (nota da tela "Entrar e criar conta"), `docs/research.md`.
- **Situação:** decided
- **A testar:** o limite de envio de e-mail do serviço embutido do Supabase e se a produção precisa de um serviço de envio próprio, com custo.

## D-008 · Estabelecimento nunca fica sem root

- **Decisão:** O banco impede que um estabelecimento fique sem *root*: nunca rebaixar nem remover o último *root*, por gatilho.
- **Motivo:** A regra "exatamente um root" (`data-model.md`) precisa valer sem depender de cada rota.
- **Alternativas:** Só no código; permitir loja órfã; bloquear e tratar a transferência como tarefa futura.
- **Decidido por:** Ivin · **Data:** 2026-12-03
- **Fontes:** revisão do PR #32 e issue #33.
- **Situação:** decided
- **A testar:** O gatilho confere no fim da transação; a 05-02 precisa recusar a exclusão de conta de um *root* com mensagem clara.

## D-009 · Id do usuário vem do Supabase Auth

- **Decisão:** `usuarios.id` é o id do usuário no Supabase Auth, sem chave estrangeira no banco.
- **Motivo:** A sessão já traz o id e ele vai direto para `exigirAcesso`, sem consulta nem coluna extra. A migração segue rodando no PostgreSQL local, que não tem o schema `auth`.
- **Alternativas:** Coluna `auth_id` única; vínculo por e-mail; decidir na 01-04.
- **Decidido por:** Ivin · **Data:** 2026-12-03
- **Fontes:** revisão do PR #32 e issue #33.
- **Situação:** decided
- **A testar:** Na 01-04, criar o usuário com o id da sessão.

## D-010 · Identificador de chave na credencial cifrada

- **Decisão:** O texto cifrado leva um identificador de chave: `v1.<kid>.<iv>.<tag>.<dados>`.
- **Motivo:** Permite trocar a chave sem invalidar as credenciais gravadas.
- **Alternativas:** Criar uma `v2` só quando precisar; só documentar a rotação; aceitar o risco.
- **Decidido por:** Ivin · **Data:** 2026-12-03
- **Fontes:** revisão do PR #32 e issue #33.
- **Situação:** decided
- **A testar:** Uma troca de chave completa, com a recifragem das credenciais antigas.
- **Ajuste (Ivin, 2026-12-04, #34):** as chaves antigas ficam em `MESA10_CHAVES_ANTERIORES` (itens `kid:base64` separados por vírgula), como foi implementado. O nome `MESA10_CHAVES_CREDENCIAL_ANTIGAS`, da #33, está substituído. O `kid` tem de 1 a 32 caracteres e entra no AAD, junto do estabelecimento. O procedimento de rotação está em `docs/architecture.md`.

## D-011 · Convites sem repetição

- **Decisão:** Um único convite pendente por estabelecimento e e-mail (sem diferenciar caixa) e e-mail não vazio, garantidos pelo banco. A expiração fica para a 05-01.
- **Motivo:** A 05-01 exige que reenviar um convite pendente não crie dois acessos. O prazo ainda depende do ponto 19.
- **Alternativas:** Coluna `expira_em` agora; sem restrição no banco.
- **Decidido por:** Ivin · **Data:** 2026-12-03
- **Fontes:** revisão do PR #32 e issue #33.
- **Situação:** decided
- **A testar:** Na 05-01, tratar o reenvio de um convite pendente.

## D-012 · HTTP do Google com `fetch` nativo

- **Decisão:** O cliente do Google (02-01) faz os pedidos HTTP com o `fetch` nativo do Node, sem biblioteca nova.
- **Motivo:** São poucas chamadas REST (OAuth, contas, locais, avaliações e resposta), o módulo fica pequeno e fácil de simular (o `fetch` é trocado nos testes), e não entra um `package-lock.json` grande.
- **Alternativas:** `googleapis`; `google-auth-library` só para o OAuth.
- **Decidido por:** Ivin · **Data:** 2026-12-08
- **Fontes:** issue #10 e `docs/specs/02-01-cliente-google-e-google-simulado.md`.
- **Situação:** decided
- **A testar:** O contrato contra o Google real, quando T-001 for aprovado.

## D-013 · Conexão com o Google pendente numa tabela temporária

- **Decisão:** O `state` do OAuth (só o hash SHA-256) e os tokens recebidos do Google (cifrados com `src/data/cifra.ts`, com `kid`, D-010) ficam na tabela `conexoes_google_pendentes` até o dono escolher o perfil. Cada linha é ligada ao usuário da sessão, vale 10 minutos, é usada uma única vez e perde os tokens ao ser usada; as vencidas são apagadas quando uma nova conexão começa. O cookie (httpOnly, secure, sameSite=lax, 10 minutos) guarda só o id opaco da linha. RLS ligado sem política, como nas outras tabelas.
- **Motivo:** O registro tem dois passos (autorizar no Google e escolher o perfil) e os tokens não podem ir ao navegador. No banco, o uso único e a ligação ao usuário são garantidos por consulta, e os tokens ficam cifrados como a credencial.
- **Alternativas:** Guardar `state` e tokens num cookie cifrado; guardar na memória do servidor (não serve na Vercel, que roda várias instâncias).
- **Decidido por:** Ivin · **Data:** 2026-12-08
- **Fontes:** issue #11 e `docs/specs/02-02-cadastro-do-estabelecimento-com-oauth.md`.
- **Situação:** decided
- **A testar:** O fluxo com o Google real, quando T-001 for aprovado, incluindo o endereço de retorno cadastrado no cliente OAuth.

## D-014 · 403 do Google só vale revogação com motivo de autorização

- **Decisão:** Um 403 do Google vira `credencial-revogada` (e pode desconectar o estabelecimento) só quando o `ErrorInfo` em `error.details` traz `ACCESS_TOKEN_SCOPE_INSUFFICIENT` ou `ACCESS_TOKEN_EXPIRED`. Os demais 403 (`SERVICE_DISABLED`, falta de permissão no local, corpo sem motivo) viram `sem-permissao`, que não desconecta e não é temporário. 401 e `invalid_grant` continuam `credencial-revogada`.
- **Motivo:** API desabilitada ou falta de permissão no local não se resolvem com uma nova autorização; desconectar nesses casos faria a recepção periódica (02-04) pedir ao *root* uma reconexão que não adianta.
- **Alternativas:** Manter todo 403 como revogação e documentar o risco.
- **Decidido por:** Ivin · **Data:** 2026-12-08
- **Fontes:** issue #45, revisão do PR #43.
- **Situação:** decided
- **A testar:** O corpo real dos 403 da Google Business Profile API, quando T-001 for aprovado.

## D-015 · Exclusão de conta apaga só o banco do Mesa10

- **Decisão:** Ao excluir a conta (05-02, #25), o Mesa10 apaga do próprio banco o nome, o e-mail, os acessos, as conexões pendentes com o Google e os convites endereçados à pessoa. O registro dela no Supabase Auth, que também guarda o e-mail, não é apagado. Quem cria a conta de novo com o mesmo e-mail volta a usar o mesmo registro do Supabase.
- **Motivo:** Apagar no Supabase Auth exige uma chave secreta nova no servidor (`SUPABASE_SECRET_KEY`, a da API de administração). Eduardo preferiu não acrescentar essa chave agora.
- **Alternativas:** Usar a API de administração do Supabase com a chave secreta, guardada só na Vercel, para apagar também o registro de autenticação. É o que completa a exclusão perante a D-005; pede só a chave e uma chamada a mais em `excluirConta`.
- **Decidido por:** Eduardo · **Data:** 2026-12-11
- **Fontes:** issues #25 e #26, spec 05-02.
- **Situação:** decided
- **A testar:** Com o Supabase real (#42): o e-mail de uma conta excluída fica só no Supabase Auth, e criar a conta de novo funciona.

## D-016 · Revogar no Google só quando a conta não tem outro estabelecimento

- **Decisão:** Ao excluir um estabelecimento (05-02), o Mesa10 só revoga a autorização no Google quando nenhum estabelecimento restante tem o perfil na mesma conta Google (o prefixo `accounts/<id>/` de `perfil_google`). Com o perfil em formato desconhecido, não revoga. Quando pula, registra o motivo no log.
- **Motivo:** O endpoint de revogação do OAuth desfaz a autorização inteira da conta Google com o cliente do Mesa10, não só o token enviado. Revogar ao excluir um de dois locais da mesma conta desconectaria o outro.
- **Alternativas:** Revogar sempre (desconecta os outros locais da conta); nunca revogar (o dono remove o acesso na conta Google); guardar o id da conta Google em `estabelecimentos` em vez de deduzi-lo do perfil.
- **Decidido por:** Eduardo, pela correção sugerida por Ivin · **Data:** 2026-12-11
- **Fontes:** issue #56, revisão do PR #55.
- **Situação:** decided; a forma de saber se a conta é a mesma foi trocada pela D-019 (o prefixo do perfil fica só para registros antigos)
- **A testar:** Com uma conta real (T-001): revogar desfaz a autorização da conta inteira, e uma nova autorização volta a valer.

## D-017 · Logs sem e-mail, nem mascarado

- **Decisão:** Nenhum log do Mesa10 leva e-mail, nem mascarado: os eventos não passam o e-mail, e a limpeza dos logs (`src/logs/limpeza.ts`) troca qualquer e-mail num texto por "[e-mail oculto]" e oculta campos de e-mail. O e-mail mascarado (`p***@exemplo.com`) continua só nas telas, para a própria pessoa.
- **Motivo:** Com um domínio próprio de uma pessoa só (`a***@sobrenome.com.br`), o e-mail mascarado ainda a identifica, e nenhum dos eventos precisava do e-mail.
- **Alternativas:** Manter o mascaramento da 01-04; esconder só a parte antes do `@`; trocar o e-mail por um hash (reversível por quem tem a lista de e-mails).
- **Decidido por:** Eduardo · **Data:** 2026-12-11
- **Fontes:** issue #57, revisão do PR #55; substitui o mascaramento nos logs da 01-04.
- **Situação:** decided
- **A testar:** -

## D-018 · Recepção a cada 15 minutos pelo pg_cron do Supabase

- **Decisão:** A recepção periódica (02-04) é agendada a cada 15 minutos pelo `pg_cron` com `pg_net` do Supabase, que chama `GET <origem>/api/cron/recepcao` com `Authorization: Bearer <CRON_SECRET>`. A origem e o segredo ficam no Supabase Vault; o agendamento está em `db/supabase/agendar-recepcao.sql`, fora de `db/migrations/`, e é aplicado uma vez por ambiente. A retenção diária continua no Cron da Vercel (`vercel.json`).
- **Motivo:** O Cron da Vercel no plano Hobby só roda uma vez por dia; um intervalo de 15 minutos em `vercel.json` faz o deploy falhar nesse plano (02-04, "Limites").
- **Alternativas:** Vercel Pro (Cron a cada 15 minutos, com custo mensal); GitHub Actions agendado (sem garantia de horário, com atrasos nos horários de pico).
- **Decidido por:** Ivin, ao aprovar o board · **Data:** 2026-12-13
- **Fontes:** issues #27 e #42, `docs/specs/02-04-recepcao-periodica-de-avaliacoes.md`, `docs/deploy.md`.
- **Situação:** decided
- **A testar:** No Supabase de produção: `cron.job_run_details` mostra uma chamada a cada 15 minutos e as respostas em `net._http_response` voltam 200 (T-002).

## D-019 · Guardar o usuário Google que autorizou, para decidir a revogação

- **Decisão:** O consentimento do Google passa a pedir também o escopo `openid`. Na troca do código, o Mesa10 lê só o `sub` (id do usuário Google) do `id_token` e o guarda em `estabelecimentos.usuario_google` (migração `0011`); na reconexão, ele é atualizado para o de quem reconectou. Ao excluir um estabelecimento, a autorização só é revogada quando nenhum estabelecimento restante tem o mesmo `usuario_google`, nem um registro antigo sem `usuario_google` na mesma conta Business. Registros sem `usuario_google` seguem a regra da D-016.
- **Motivo:** A autorização do OAuth é por usuário Google, não por conta Business. Com a D-016, dois locais em contas Business diferentes autorizados pela mesma pessoa eram vistos como contas distintas, e excluir um podia revogar a autorização do outro. E dois usuários diferentes na mesma conta Business impediam uma revogação que não afetaria ninguém.
- **Alternativas:** Manter a D-016 com o risco registrado; pedir também `email` (dado pessoal desnecessário, D-005); consultar o `tokeninfo` do Google a cada exclusão (mais uma chamada e dependência de um token válido).
- **Decidido por:** Ivin ("vamos resolver agora", revisão do PR #58) · **Data:** 2026-12-13
- **Fontes:** issue #56, revisão do PR #55, `docs/validacao-final.md`.
- **Situação:** decided
- **A testar:** Com uma conta real (T-001): o `id_token` vem com `sub` quando o escopo `openid` é pedido, e o mesmo usuário em duas contas Business recebe o mesmo `sub`.

## D-020 · Só planos gratuitos dos serviços

- **Decisão:** Produção usa só planos gratuitos: Vercel Hobby, Supabase Free, a faixa gratuita de um serviço de envio de e-mail para o SMTP do Supabase Auth e a de um monitor de disponibilidade. O backup do banco, que o Supabase Free não faz, é uma rotina semanal da equipe com `pg_dump`, cópia cifrada e no máximo 4 semanas guardadas (`docs/deploy.md`).
- **Motivo:** Pedido de Ivin: só serão usadas as versões gratuitas desses serviços. Mantém o custo fixo em zero, e o teto de R$ 1.500 por mês fica para a IA.
- **Alternativas:** Supabase Pro (backup diário de 7 dias e sem pausa, com custo mensal); Vercel Pro (Cron a cada minuto, com custo mensal).
- **Decidido por:** Ivin, na revisão do PR #58 · **Data:** 2026-12-13
- **Fontes:** [Supabase Backups](https://supabase.com/docs/guides/platform/backups), [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Project Pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [Vercel Hobby](https://vercel.com/docs/plans/hobby), lidos em 2026-12-13.
- **Situação:** decided
- **A testar:** O projeto não pausa com a recepção a cada 15 minutos; a restauração de um backup semanal funciona num projeto de teste (T-003); os termos da Vercel permitem o uso do cliente no Hobby.
