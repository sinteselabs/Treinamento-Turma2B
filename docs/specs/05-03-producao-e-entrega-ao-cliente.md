# Produção e entrega ao cliente

**Fase:** 5 · Convites, privacidade e lançamento · **Situação:** entregue, em revisão (Google real bloqueado por T-001; criação dos projetos depende do cliente; só planos gratuitos, D-020) · **Necessita:** todas as tarefas anteriores

## O que faz

Coloca o MVP no ar com o Google real e deixa o cliente em condição de manter o sistema sozinho: ambiente de produção, monitoramento, verificação final de acessibilidade e um guia de operação.

## O que não faz

- Medições após o lançamento (qualidade das respostas, velocidade real): ficam como T-004 e T-008, medidas no piloto.

## Concluído quando

- [x] Produção na Vercel e no Supabase em São Paulo, com variáveis de ambiente próprias e backup do banco ligado. *Entregue em código e configuração: `vercel.json` na região `gru1`, verificação das variáveis de produção e passo a passo em `docs/deploy.md`. Criar os projetos na Vercel e no Supabase cabe à pessoa responsável. Só planos gratuitos (D-020): o backup é a rotina semanal de `docs/deploy.md`, porque o Supabase Free não faz backup automático.*
- [ ] O modo Google real funciona em produção com o acesso aprovado (T-001); se a aprovação não tiver saído, isso é registrado como bloqueio e o resto da tarefa segue. *Bloqueado: o teste com conta Google real aguarda a aprovação de acesso à Business Profile API (T-001 em `docs/test-plan.md`); o passo a passo para quando ela sair está em `docs/deploy.md`, "Google real".*
- [x] O deploy em produção só acontece a partir da branch principal com verificações aprovadas, e há um jeito documentado de voltar à versão anterior.
- [x] Um monitor de disponibilidade avisa quando o sistema cai (Q-04), e falhas das tarefas agendadas e da IA geram alerta. *A rota `/api/saude` e os alertas estão no código; o serviço de monitoramento externo e o webhook são configurados pela pessoa responsável (`docs/guia-de-operacao.md`).*
- [x] Revisão de acessibilidade por teclado e leitor de tela em todas as telas, além do teste automático (T-007). *Teclado e árvore de acessibilidade (o que o leitor de tela recebe) conferidos em todas as telas; a conferência com NVDA e VoiceOver reais é feita por uma pessoa, pelo roteiro de `docs/acessibilidade.md`.*
- [x] Um guia de operação para o cliente: como rodar, variáveis de ambiente, como trocar segredos, como mudar o teto de IA e os tons, o que fazer quando um estabelecimento desconecta.
- [x] O mapa de código está atualizado com todas as áreas criadas.

## Divisão em issues

Cada linha vira uma issue. A coluna "Concluído quando" diz quais itens daquela lista, pela posição, a issue entrega.

| Issue | Entrega | Concluído quando | Necessita |
|---|---|---|---|
| a | Produção, deploy pela branch principal e Google real | 1, 2, 3 | nada |
| b | Monitoramento e alertas | 4 | a |
| c | Revisão de acessibilidade em todas as telas | 5 | nada |
| d | Guia de operação para o cliente e mapa de código final | 6, 7 | a |

## Testes

- **Ponta a ponta:** UC-01, UC-02, UC-03, UC-05 e UC-06 no ambiente de teste com o Google real, quando aprovado.
- **Linhas do plano de testes:** T-001, T-003, T-007, T-008.

## Onde no código

Configuração na raiz, `docs/`, `AGENTS.md`.

## Vem de

NFR-02, NFR-04, NFR-05, D-001, D-003, D-005.

## Resultado da entrega

Entregue em 2026-12-13 (#27, #42, #28, #29, #30), em quatro tarefas paralelas integradas na mesma branch.

- **Produção e deploy (a, #27, #42):** `vercel.json` põe as funções em São Paulo (`gru1`), desliga o deploy automático da `main` pela integração Git e agenda a retenção diária. O workflow `.github/workflows/deploy-producao.yml` publica só um commit da `main` que passou na Verificação (ou à mão, na `main`): `vercel pull`, conferência das variáveis com `scripts/verificar-producao.mjs`, `npm run db:migrate` no banco de produção e `vercel deploy --prebuilt --prod`; um passo que falha deixa produção na versão anterior. `src/config/producao.ts` lista as variáveis obrigatórias e os seletores que não podem ser `simulado`; o servidor confere na subida (`instrumentation.ts`) e escreve um alerta por problema, sem valores e sem cair. As variáveis "Sensitive" chegam vazias no `vercel pull` e contam como presentes no workflow. A recepção roda a cada 15 minutos pelo `pg_cron` do Supabase (`db/supabase/agendar-recepcao.sql`, segredo no Vault, D-018). `docs/deploy.md` traz ambientes, variáveis, Supabase Auth, migrações, backup, segredos do GitHub, Google real e como voltar à versão anterior.
- **Monitoramento (b, #28):** `app/api/saude/route.ts` responde 200 ou 503 conforme o banco responde em 2 s (`src/monitoring/saude.ts`), sem dado e sem cache. `src/monitoring/alerta.ts` registra `[mesa10:alerta]` pela saída de log de `src/ai/registro.ts` e, com `MESA10_ALERTA_WEBHOOK`, posta no chat (`src/monitoring/webhook.ts`, limite de 3 s, nunca derruba quem chamou). As rotas de cron alertam quando a recepção, a rodada de respostas ou a retenção falham; os avisos do teto de IA usam o mesmo caminho.
- **Acessibilidade (c, #29):** `tests/e2e/acessibilidade.spec.ts` revisa todas as telas a 1280 e 360 px: axe (WCAG 2.2 AA), ordem e visibilidade do foco pelo Tab, menu no celular, rolagem lateral e árvore de acessibilidade. Corrigidas as telas públicas sem as regiões da página (`src/ui/EstruturaPublica.tsx`) e o foco perdido depois de enviar um formulário (`src/ui/foco.ts`). Relatório tela por tela e roteiro do leitor de tela em `docs/acessibilidade.md`.
- **Guia e mapa (d, #30):** `docs/guia-de-operacao.md`, para quem mantém o sistema sem conhecer o código: como rodar, variáveis de ambiente (obrigatórias em produção), troca de cada segredo, teto de IA e preços, tons de voz por migração nova, estabelecimento desconectado, monitor e alertas, volta à versão anterior e limites conhecidos. `MESA10_ALERTA_WEBHOOK` entrou em `.env.example`; `docs/code-roadmap.md` cobre todas as pastas; `AGENTS.md` cita o deploy de produção.
- **Testes:** `tests/unit/config-producao.test.ts` (variáveis, seletores, script com `--env-file` e variáveis sensíveis), `tests/unit/monitoramento-alerta.test.ts`, `monitoramento-saude.test.ts`, `monitoramento-retencao.test.ts` e `rota-recepcao-respostas.test.ts` (alertas e webhook), `tests/unit/ui-acessibilidade.test.tsx` e `tests/e2e/acessibilidade.spec.ts`.

Limites: o Google real não foi testado (T-001 bloqueado pela aprovação da Business Profile API). Os projetos na Vercel e no Supabase, a rotina de backup (plano gratuito, D-020), o SMTP próprio, o monitor externo e o webhook são configurados pela pessoa responsável. A conferência com leitor de tela real é manual. A troca da chave de cifra não tem comando pronto para gravar de novo as credenciais. Dois locais em contas Business diferentes autorizados pelo mesmo usuário Google são reconhecidos pelo id do usuário Google (D-019), ainda sem teste com conta real (T-001).

## Como testar

1. `npm run db:up`, `npm run db:migrate` e `npm test` (inclui a revisão de acessibilidade).
2. Conferência de produção: `VERCEL_ENV=production node --experimental-strip-types scripts/verificar-producao.mjs` com um `.env` vazio lista as variáveis que faltam e sai com código 1; com todas definidas, diz "nenhum problema".
3. Saúde: com `npm run dev`, `curl -i http://localhost:3000/api/saude` dá 200 e `{"situacao":"ok"}`; com `npm run db:down`, 503 e `{"situacao":"falha"}`.
4. Alertas: com `MESA10_ALERTA_WEBHOOK` apontando para um canal de teste e `CRON_SECRET` em `.env.local`, derrube o banco e chame `curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/recepcao`: o log mostra `[mesa10:alerta] recepção de avaliações falhou` e a mensagem chega ao canal.
5. Guia: siga `docs/guia-de-operacao.md`, "Como rodar", numa máquina limpa, e confira que cada variável de `.env.example` aparece na tabela do guia.
