# Plano de testes

**Projeto:** Mesa10 · **Versão:** 0.2 · **Data:** 2026-11-26

> **Em resumo:** estes itens verificam as decisões de arquitetura, a resposta automática por IA, a privacidade e as qualidades críticas da primeira versão. Cada linha aponta para a tarefa do MVP que a executa; as medições após lançamento permanecem pendentes.

## A verificar

| # | O que é verificado | Nível | Vem de | Tarefa | Como | Situação |
|---|---|---|---|---|---|---|
| T-001 | O Google aprova o acesso à API e a tela OAuth atende aos requisitos aplicáveis. | por uma pessoa | D-001 | 02-02, 05-03 | Enviar o pedido e validar o fluxo OAuth em ambiente de teste. | a fazer |
| T-002 | A tarefa agendada consulta avaliações a cada 15 minutos no stack escolhido. | integração | D-002 | 02-04 | Executar a tarefa contra a API simulada e medir o intervalo. | a fazer |
| T-003 | Vercel e Supabase oferecem região e custo compatíveis com a decisão. | por uma pessoa | D-003 | 01-01, 05-03 | Conferir região, plano e fatura inicial ao criar as contas. | em andamento: Supabase Free em `sa-east-1` conferido em 2026-12-03; Vercel bloqueada até liberarem o repositório na organização |
| T-004 | As respostas geradas têm qualidade aceitável e o consumo do Claude Haiku 5.5 cabe no orçamento. | medição após lançamento | D-004 | 03-02, 03-04 | Medir amostras de respostas e tokens do piloto. | a fazer |
| T-005 | Nome e e-mail não são enviados à IA e dados são apagados no prazo previsto. | integração | D-005 | 02-01, 02-02, 03-02, 05-02 | Inspecionar o pedido ao modelo e executar rotina de retenção. | em andamento: 02-01 coberta em 2026-12-08, a avaliação do Google chega sem e-mail (nem no nome nem no texto) e sem outro dado do autor além do nome exibido (`tests/unit/google-conversao.test.ts` e o contrato em `tests/integration/google-contrato.test.ts`); faltam 02-02, 03-02 e 05-02 |
| T-006 | Avaliações novas recebem resposta em português no tom escolhido sem identificadores na IA. | integração | AI-01 | 03-02, 03-03 | Executar o fluxo contra serviços simulados. | a fazer |
| T-007 | As telas atendem a WCAG 2.2 AA. | ponta a ponta | Q-01 | 01-03, 04-03, 05-03 | Testes automatizados e revisão por teclado/leitor de tela. | em andamento: peças e estrutura das telas cobertas (01-03) |
| T-008 | As telas principais carregam em até 3 segundos em 4G. | medição após lançamento | Q-03 | 04-03, 05-03 | Medir a experiência em ambiente de produção. | a fazer |
| T-009 | Nenhum nome ou e-mail é enviado à IA. | integração | Q-05 | 02-01, 03-02 | Inspecionar a carga enviada ao modelo. | em andamento: 02-01 coberta em 2026-12-08, nenhum e-mail sai do cliente do Google, real ou simulado (`tests/unit/google-conversao.test.ts`, `tests/integration/google-contrato.test.ts` e `google-real-api.test.ts`); falta a 03-02 trocar o nome por "[nome]" no pedido ao modelo |
| T-010 | As métricas batem com os valores esperados em cada recorte, nas datas de borda e no fuso de São Paulo. | unitário | FR-07, FR-09, FR-10 | 04-01 | Calcular sobre uma carga conhecida. | a fazer |
| T-011 | Os períodos de aumento drástico seguem a regra confirmada no ponto 17. | unitário | FR-08 | 04-02 | Séries de exemplo com e sem picos. | a fazer |
| T-012 | Ninguém vê dados de estabelecimento ao qual não tem acesso, e o convidado não altera o tom nem convida. | integração | FR-11, FR-12 | 01-02, 01-04, 02-02, 03-01, 04-03, 05-01 | Chamar cada rota com *root*, convidado e sem acesso. | em andamento: a regra de `exigirAcesso` está coberta (01-02); as rotas internas sem sessão levam a Entrar (01-04); falta o acesso por estabelecimento em cada tela |
| T-013 | Nenhuma avaliação ou resposta com mais de 90 dias continua guardada. | integração | D-005, FR-10 | 02-03, 05-02 | Executar a retenção sobre avaliações de 89, 90 e 91 dias. | a fazer |
| T-014 | Uma avaliação nunca é gravada, respondida ou publicada duas vezes. | integração | UC-02 | 02-04, 03-03 | Repetir rodadas e publicações contra o Google simulado. | a fazer |
| T-015 | Ao atingir o teto mensal de IA, as respostas param e a equipe é avisada. | integração | UC-02, D-004 | 03-04 | Simular o uso do mês até o teto. | a fazer |
