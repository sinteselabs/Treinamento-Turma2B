# Plano de testes

**Projeto:** Mesa10 · **Versão:** 0.1 · **Data:** 2026-11-20

> **Em resumo:** estes itens verificam as decisões de arquitetura, a resposta automática por IA, a privacidade e as qualidades críticas da primeira versão. As linhas ligadas às tarefas 01-01 a 01-03 serão executadas durante o primeiro incremento; as medições após lançamento permanecem pendentes.

## A verificar

| # | O que é verificado | Nível | Vem de | Tarefa | Como | Situação |
|---|---|---|---|---|---|---|
| T-001 | O Google aprova o acesso à API e a tela OAuth atende aos requisitos aplicáveis. | por uma pessoa | D-001 | 01-02 | Enviar o pedido e validar o fluxo OAuth em ambiente de teste. | a fazer |
| T-002 | A tarefa agendada consulta avaliações a cada 15 minutos no stack escolhido. | integração | D-002 | 01-03 | Executar a tarefa contra a API simulada e medir o intervalo. | a fazer |
| T-003 | Vercel e Supabase oferecem região e custo compatíveis com a decisão. | por uma pessoa | D-003 | 01-01 | Conferir região, plano e fatura inicial ao criar as contas. | a fazer |
| T-004 | As respostas geradas têm qualidade aceitável e o consumo do Claude Haiku 5.5 cabe no orçamento. | medição após lançamento | D-004 | - | Medir amostras de respostas e tokens do piloto. | a fazer |
| T-005 | Nome e e-mail não são enviados à IA e dados são apagados no prazo previsto. | integração | D-005 | 01-02 | Inspecionar o pedido ao modelo e executar rotina de retenção. | a fazer |
| T-006 | Avaliações novas recebem resposta em português no tom escolhido sem identificadores na IA. | integração | AI-01 | - | Executar o fluxo contra serviços simulados. | a fazer |
| T-007 | As telas atendem a WCAG 2.2 AA. | ponta a ponta | Q-01 | - | Testes automatizados e revisão por teclado/leitor de tela. | a fazer |
| T-008 | As telas principais carregam em até 3 segundos em 4G. | medição após lançamento | Q-03 | - | Medir a experiência em ambiente de produção. | a fazer |
| T-009 | Nenhum nome ou e-mail é enviado à IA. | integração | Q-05 | - | Inspecionar a carga enviada ao modelo. | a fazer |
