# Esquema do banco e acesso por papel

**Fase:** 1 · Fundação · **Situação:** em revisão · **Necessita:** 01-01

## O que faz

Cria as tabelas da primeira versão, seguindo `docs/data-model.md`, com as regras que o banco consegue garantir sozinho, e a função única que decide se um usuário pode ver ou mudar algo de um estabelecimento. A partir daqui, toda rota que lê ou grava dados de um estabelecimento passa por essa função.

## O que não faz

- Assinatura e pagamento: próxima versão (D-006).
- Telas: ficam nas tarefas de cada tela.
- O texto dos tons de voz: depende do cliente (ponto 10). Aqui entram só tons provisórios para desenvolvimento.

## Concluído quando

- [x] Existem as tabelas de usuário, estabelecimento, acesso, convite, credencial do Google, tom de voz, avaliação, resposta e uso de IA, com uma migração versionada.
- [x] O banco recusa: um perfil do Google registrado duas vezes; a mesma avaliação do Google duas vezes no mesmo estabelecimento; duas respostas para a mesma avaliação; dois acessos para o mesmo par usuário e estabelecimento; um estabelecimento com mais de um *root*.
- [x] A credencial do Google é guardada cifrada, com a chave lida de variável de ambiente, e nunca volta em texto aberto por nenhuma consulta de tela.
- [x] A tabela de avaliação não tem campo para e-mail do autor.
- [x] Existe uma função de autorização (por exemplo `exigirAcesso(usuario, estabelecimento, papel)`) que nega quem não tem acesso e nega ao convidado o que é só do *root*.
- [x] Uma carga de dados de desenvolvimento cria um dono, um convidado, dois estabelecimentos e avaliações de exemplo, sem dados reais.

## Testes

- **Unitário:** cada regra da função de autorização: *root* pode tudo do seu estabelecimento; convidado só lê métricas; sem acesso, nada; acesso a um estabelecimento não vale para outro.
- **Integração:** cada restrição de unicidade listada acima é recusada pelo banco; a credencial gravada não aparece em texto aberto na tabela.
- **Linhas do plano de testes:** T-012.

## Como é construído

- **Abordagem:** a autorização fica no servidor, em um único módulo chamado por todas as rotas. Políticas de segurança por linha no Supabase (RLS) podem ser somadas como segunda barreira, mas não substituem a função.
- **O que toca que outros usam:** o esquema inteiro e a função de autorização. Todas as tarefas das fases 2 a 5 dependem dos dois.
- **Risco:** mudar o esquema depois custa migrações em cascata. Revisar o esquema com Ivin antes do merge, comparando campo a campo com `docs/data-model.md`.

## Onde no código

Áreas planejadas: Dados (`db/`) e Acesso (`src/access/`).

## Vem de

FR-01, FR-02, FR-11, FR-12, D-002, D-005.

## Resultado da entrega

**Issue #6, 2026-12-03.** Entregues:

- Migrações `0002` (usuários, tons de voz, estabelecimentos, acessos, convites) e `0003` (credencial do Google, avaliações, respostas, uso de IA), com RLS ligado e sem política, como segunda barreira no Supabase.
- Credencial cifrada com AES-256-GCM (`src/data/cifra.ts`, chave em `MESA10_CHAVE_CREDENCIAL`), amarrada ao estabelecimento; entra e sai só por `src/data/credenciais.ts`.
- `exigirAcesso` em `src/access/exigirAcesso.ts`.
- Carga de desenvolvimento `npm run db:seed` (só banco local, dados inventados, dois tons provisórios).

**Correções da revisão (#33), 2026-12-03:** o banco recusa rebaixar ou remover o último *root* (D-008); `usuarios.id` é o id do Supabase Auth (D-009); a credencial cifrada leva o identificador da chave (D-010); convite pendente não se repete e e-mail vazio é recusado (D-011). Entraram testes de RLS, domínios, convites, exclusão em cascata, autorização em banco real e cifra. O papel de conexão e o alcance do RLS estão em `docs/architecture.md`.

Limites: o banco não obriga que um estabelecimento recém-criado já tenha *root*; quem registrar (02-02) deve criar o acesso na mesma transação. As migrações não foram aplicadas no Supabase.

Quem já tinha aplicado `0002` e `0003` no banco local precisa recriá-lo: `docker compose down -v`, `npm run db:up` e `npm run db:migrate`.

**Pendente:** revisão do esquema com Ivin, campo a campo com `docs/data-model.md`, antes do merge. Assinatura e pagamento ficaram de fora (D-006).

**Complementos da segunda revisão (#34), 2026-12-04:**

- Ajuste de nome (Ivin, 2026-12-04): as chaves antigas ficam em `MESA10_CHAVES_ANTERIORES`, como implementado; o nome `MESA10_CHAVES_CREDENCIAL_ANTIGAS` da #33 está substituído (D-010).
- Esquema, editado em `0002` e `0003` (ainda não aplicadas no Supabase): `usuarios.nome`, `usuarios.email`, `tons_de_voz.nome` e `tons_de_voz.instrucao` não aceitam texto vazio ou só com espaços; `segredo_cifrado` exige `kid` de 1 a 32 caracteres, iv com 16, tag com 22 e dados não vazios.
- `cifra.ts`: recusa chave fora do base64 canônico ou toda zerada, a atual e as anteriores, e lista de anteriores malformada; o `kid` tem de 1 a 32 caracteres e entra no AAD. Credenciais gravadas antes deste ajuste não abrem mais, e nenhuma real foi gravada.
- `credenciais.ts`: recusa id de estabelecimento que não é UUID antes do banco, e segredo vazio.
- Testes novos em `tests/integration/validacoes.test.ts` e `tests/unit/cifra.test.ts`; `regras.test.ts` cria uma loja por teste e `criarCenario` usa nomes únicos.
- Documentação: rotação da chave em `docs/architecture.md`; Assinatura e Pagamento fora da primeira versão e campos de apoio em `docs/data-model.md`; ordem de transferência do *root* nas specs 02-02 e 05-02.
- Opcionais registrados em `docs/architecture.md`, sem mudança: o gatilho do *root* continua sem `security definer` até a escolha de um papel próprio, e o risco do `TRUNCATE acessos` é aceito.

Quem já tinha o banco local precisa recriá-lo de novo: `docker compose down -v`, `npm run db:up` e `npm run db:migrate`.

## Como testar

1. `npm ci`, copiar `.env.example` para `.env.local` e `npm run db:up`.
2. `npm run db:migrate` e `npm run db:seed` (pode repetir).
3. `npm test`: 39 testes unitários, 55 de integração e 1 de ponta a ponta passam.
