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

## Conexão com o banco e RLS

- A única conexão é a de `DATABASE_URL`. No banco local, o papel é `mesa10`, dono das tabelas.
- No Supabase, a conexão direta usa o papel `postgres`, que cria e é dono das tabelas na migração.
- O dono das tabelas (sem `FORCE`) e o `service_role` ignoram o RLS. Portanto o RLS, ligado sem política, **não** protege o que a aplicação lê com essa conexão: ele só fecha a Data API (`anon` e `authenticated`).
- O isolamento entre estabelecimentos na aplicação depende de `exigirAcesso` em toda rota. Usar um papel próprio, sujeito ao RLS e com políticas, é uma decisão ainda não tomada. Se ela vier, rever o gatilho do *root* (D-008), que roda com as permissões de quem executa e precisa enxergar `estabelecimentos`.

## Decisões e pontos abertos

- D-001 a D-005 formam esta arquitetura; D-006 permanece aberto para a próxima versão.
- A aprovação do Google e os requisitos da tela OAuth precisam ser validados antes do lançamento.
- Metas numéricas de sucesso ainda dependem do cliente.
