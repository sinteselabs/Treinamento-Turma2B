# Arquitetura

**Projeto:** Mesa10 · **Versão:** 0.1 · **Data:** 2026-11-20

> **Em resumo:** o Mesa10 é uma aplicação Next.js hospedada na Vercel, com PostgreSQL no Supabase. Donos autorizam o acesso ao Google por OAuth no projeto do Mesa10; tarefas agendadas buscam avaliações e o Claude Haiku 5.5 gera respostas. Nome e e-mail não chegam ao modelo. Pagamentos não entram na primeira versão.

## Visão geral

```
Navegador -> Next.js na Vercel -> PostgreSQL no Supabase
                         -> Google Business Profile API (OAuth)
                         -> Claude Haiku 5.5
Tarefa agendada -> Google Business Profile API -> geração/publicação da resposta
```

## Partes

| Parte | Onde executa | Responsabilidade |
|---|---|---|
| Interface e API | Next.js na Vercel | Telas, autenticação, regras de acesso e endpoints. |
| Dados | PostgreSQL no Supabase | Usuários, estabelecimentos, acessos, avaliações e respostas. |
| Integração Google | API e tarefa agendada | OAuth, leitura de avaliações e publicação de respostas. |
| IA | API Anthropic | Geração de resposta em português no tom escolhido. |

## Fluxo principal · nova avaliação

1. A tarefa agendada consulta avaliações de estabelecimentos conectados.
2. Uma avaliação nova é persistida e enviada à IA sem nome ou e-mail.
3. A resposta recebe o primeiro nome somente antes da publicação no Google.
4. Falhas deixam a avaliação pendente para nova tentativa; nada é publicado parcialmente.

## Fluxo de registro · conectar com o Google (02-02)

O código fica em `src/establishments/`; as rotas em `app/` só chamam esse módulo.

1. Em "Registrar estabelecimento" (`/estabelecimentos/novo`), o dono clica em "Conectar com o Google". A Server Action apaga as conexões vencidas, cria uma linha em `conexoes_google_pendentes` (D-013) com o usuário da sessão e o hash SHA-256 de um `state` aleatório, grava o id dela no cookie `mesa10_conexao_google` (httpOnly, secure, sameSite=lax, 10 minutos) e leva ao consentimento do Google com o `state` e o endereço de retorno `<origem>/google/retorno`.
2. O Google volta a `/google/retorno` com `code` e `state`. A rota confere que a conexão do cookie é do usuário da sessão, não foi usada, não venceu e que o hash do `state` confere. Sem `state`, com `state` trocado ou repetido, recusa. Troca o código por tokens e os guarda cifrados na conexão (contexto da cifra: o id da conexão). Negar no Google ou o Google recusar o código marca a conexão como usada e mostra "O acesso ao Google falhou". O código não vai adiante: a rota volta à tela sem ele.
3. A tela lista os perfis da conta (`listarLocais`). Conta sem perfil: explica que o perfil é obrigatório e apaga os tokens.
4. O dono escolhe o perfil. Numa única transação, com a conexão travada (`for update`): confere que o perfil está na conta conectada, cria o estabelecimento com o tom padrão, guarda o token de renovação como credencial (`guardarCredencial`), cria o acesso *root* (D-008) e marca a conexão como usada, sem tokens. Qualquer erro desfaz tudo. Um segundo envio encontra a conexão usada e o perfil já do dono, e vai ao mesmo estabelecimento. Perfil de outra conta é recusado (a unicidade de `perfil_google` cobre a corrida). Ao fim, vai a `/painel?estabelecimento=<id>`.
5. Reconexão (#12, `src/establishments/reconexao.ts`): perfil do próprio dono, desconectado. Pela tela `/estabelecimentos/novo?reconectar=<id>` (link "Reconectar <nome>" na própria tela), só o *root* (`exigirAcesso`) começa; o id vai no cookie `mesa10_reconectar` (mesmas opções) e o retorno do Google volta à tela com ele. O perfil escolhido tem de ser o `perfil_google` do estabelecimento pedido (outro: recusa, nada muda, a conexão segue para escolher o certo). Na mesma transação do passo 4, troca a credencial (`guardarCredencial`, que atualiza `atualizada_em`), volta a situação a `conectado` e marca a conexão como usada. Escolher pelo fluxo comum o perfil de um estabelecimento próprio desconectado também reconecta.
6. Sem token de renovação na conexão, o acesso ao Google falhou: nada é registrado nem reconectado. Um retorno sem `state` ou com ele trocado não apaga o cookie da conexão (pode vir de um link de outro site); só a conexão usada ou vencida o apaga.

Com o Google simulado, o consentimento é a tela `/dev/google/consentimento` (só fora de produção; 404 com o Google real ou com `VERCEL_ENV=production`), com "Permitir" e "Negar".

| Variável | O que guarda |
|---|---|
| `MESA10_GOOGLE` | `simulado` ou `real`. Vazio: o real se `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` existem, senão o simulado fora de produção. O simulado é recusado com `VERCEL_ENV=production`. |
| `GOOGLE_CLIENT_ID` | Id do cliente OAuth do projeto do Mesa10 no Google Cloud (D-001). O endereço `https://<domínio>/google/retorno` precisa estar cadastrado nele. |
| `GOOGLE_CLIENT_SECRET` | Segredo desse cliente. Nunca no repositório. |
| `GOOGLE_CONTRATO_REAL`, `GOOGLE_TESTE_RENOVACAO` | Só no teste de contrato manual contra o Google real (02-01). |

## Qualidades

| Nº | Qualidade | Meta | Como é atendida | Como verificar | Vem de |
|---|---|---|---|---|---|
| Q-01 | Acessibilidade | WCAG 2.2 AA | Componentes acessíveis e navegação por teclado. | Teste manual e automatizado. | NFR-02 |
| Q-02 | Compatibilidade | Navegadores atuais em celular e computador. | Interface responsiva em Next.js. | Teste ponta a ponta. | NFR-03 |
| Q-03 | Velocidade | Telas principais em até 3 s em 4G. | Renderização otimizada e consultas indexadas. | Medição após deploy. | NFR-04 |
| Q-04 | Disponibilidade | 99% mensal. | Serviços gerenciados e monitoramento. | Medição após lançamento. | NFR-05 |
| Q-05 | Privacidade | Nenhum nome ou e-mail na IA. | Minimização, acesso por papel e credenciais protegidas. | Teste de integração e revisão. | NFR-06, D-005 |

## Custos previstos

| Serviço | Estimativa mensal | Observação |
|---|---:|---|
| Vercel e Supabase | R$ 265 a R$ 295 | Conforme pesquisa; acompanhar consumo. |
| Claude Haiku 5.5 | Conforme volume de respostas | Medir tokens no piloto. |

## Segurança e privacidade

- Credenciais OAuth não aparecem em telas, logs nem chamadas à IA.
- Avaliações e respostas são apagadas após 90 dias.
- Acesso é limitado ao estabelecimento e ao papel do usuário.
- **Riscos aceitos em Entrar e Criar conta (registrados em 2026-12-08, #41):**
  - As telas dizem se o e-mail já tem conta ("Este e-mail já tem conta" e "Não há conta com este e-mail"), como a spec 01-04 exige. Isso permite descobrir quem usa o Mesa10 testando e-mails.
  - O app não tem limite de taxa próprio nos pedidos de link: vale só o limite do Supabase Auth (erro 429, mostrado como "Muitos pedidos de link agora"). A consulta de conta acima também não tem limite no app.

## Conexão com o banco e RLS

- A única conexão é a de `DATABASE_URL`. No banco local, o papel é `mesa10`, dono das tabelas.
- No Supabase, a conexão direta usa o papel `postgres`, que cria e é dono das tabelas na migração.
- O dono das tabelas (sem `FORCE`) e o `service_role` ignoram o RLS. Portanto o RLS, ligado sem política, **não** protege o que a aplicação lê com essa conexão: ele só fecha a Data API (`anon` e `authenticated`).
- O isolamento entre estabelecimentos na aplicação depende de `exigirAcesso` em toda rota. Usar um papel próprio, sujeito ao RLS e com políticas, é uma decisão ainda não tomada. Se ela vier, rever o gatilho do *root* (D-008), que roda com as permissões de quem executa e precisa enxergar `estabelecimentos`.
- **Gatilho do *root* sem `security definer` (registrado em 2026-12-04, #34):** sob um papel sujeito ao RLS e sem política em `estabelecimentos`, o gatilho `exigir_root_restante` não enxerga a loja e deixaria rebaixar o *root*. Hoje a única conexão é a do dono das tabelas, então isso não acontece. A troca para `security definer`, mantendo o `search_path` fixo, fica para quando o papel próprio for escolhido.
- **`TRUNCATE acessos` (registrado em 2026-12-04, #34):** não dispara gatilhos por linha e deixa estabelecimentos sem *root*. O risco é aceito: exige o privilégio de `TRUNCATE`, que só o dono das tabelas tem, e a aplicação nunca usa esse comando.

## Chave da credencial e rotação

A credencial do Google é cifrada com AES-256-GCM (`src/data/cifra.ts`). O texto gravado é `v1.<kid>.<iv>.<tag>.<dados>` (D-010). O AAD liga cada texto à versão, ao `kid` e ao estabelecimento. Os tokens da conexão pendente (D-013) usam a mesma cifra e o mesmo formato, com o contexto `conexao-pendente:<id>`; vivem só 10 minutos, então não precisam ser recifrados numa troca de chave, basta manter a chave antiga em `MESA10_CHAVES_ANTERIORES` por esse tempo.

| Variável | O que guarda |
|---|---|
| `MESA10_CHAVE_CREDENCIAL` | A chave atual: 32 bytes em base64 canônico, nunca toda zerada. Cifra e abre. |
| `MESA10_CHAVE_CREDENCIAL_ID` | O `kid` da chave atual: de 1 a 32 caracteres, só letras, números, `_` e `-`. Padrão `k1`. |
| `MESA10_CHAVES_ANTERIORES` | As chaves antigas, só para abrir: itens `kid:base64` separados por vírgula. A lista só é lida ao ser usada, ao abrir um texto cifrado com chave antiga; aí, um item malformado invalida a lista inteira. |

Para trocar a chave:

1. Gerar a chave nova: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
2. Escolher um `kid` novo, que nunca foi usado (por exemplo `k2`).
3. Na Vercel, acrescentar a chave atual a `MESA10_CHAVES_ANTERIORES` como `<kid atual>:<chave atual>`, e depois trocar `MESA10_CHAVE_CREDENCIAL` pela chave nova e `MESA10_CHAVE_CREDENCIAL_ID` pelo `kid` novo. Publicar.
4. Recifrar as credenciais: para cada estabelecimento, ler com `lerCredencial` e gravar de novo com `guardarCredencial`. Conferir que nenhum `segredo_cifrado` começa mais com `v1.<kid antigo>.`.
5. Aposentar a chave antiga: tirá-la de `MESA10_CHAVES_ANTERIORES`, publicar e apagá-la de onde estiver guardada.

Nunca grave chaves no repositório. Se uma chave vazar, faça a troca na hora e trate o caso também como um vazamento das credenciais do Google: peça a cada *root* que reconecte o estabelecimento.

## Decisões e pontos abertos

- D-001 a D-005 formam esta arquitetura; D-006 permanece aberto para a próxima versão.
- A aprovação do Google e os requisitos da tela OAuth precisam ser validados antes do lançamento.
- Metas numéricas de sucesso ainda dependem do cliente.
