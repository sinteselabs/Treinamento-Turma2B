<!-- blueprint:start -->
## Blueprint

Mesa10 centraliza avaliações do Google, responde com IA e mostra métricas para estabelecimentos.

| O quê | Onde |
|---|---|
| Documentos | `docs/` |
| Plano e especificações | `docs/plan.md` e `docs/specs/` |
| Estado do projeto | `.blueprint/state.md` |
| Decisões | `docs/decisions.md` |
| Plano de testes | `docs/test-plan.md` |
| Mapa de código | `docs/code-roadmap.md` |
| Diário e marcos | `.blueprint/journal/` |

| Para | Executar |
|---|---|
| Rodar, testar, construir e validar | Criado pela tarefa 01-01. |

### Decisões que não devem ser contrariadas

- D-001 · Google por OAuth no projeto do Mesa10.
- D-002 · TypeScript, Next.js, PostgreSQL e tarefas agendadas.
- D-003 · Vercel e Supabase em São Paulo.
- D-004 · Claude Haiku 5.5 para respostas.
- D-005 · Minimização e proteção de dados desde a concepção.
- D-007 · Supabase Auth com link de entrada por e-mail, sem senha.

### Como trabalhar

1. Leia `.blueprint/state.md`, o plano e a especificação antes de começar uma tarefa.
2. Faça uma tarefa por vez, na ordem do plano, e declare seu número antes de iniciar.
3. Todo PR deve ser revisado por alguém diferente do autor.
4. Uma decisão cara de desfazer depende de escolha da pessoa usuária.
5. Não grave chaves, tokens ou senhas no repositório.
6. Entregas incluem testes, resultado e instruções de validação na especificação.
7. Registre cada sessão em `.blueprint/journal/sessions/`.
<!-- blueprint:end -->
