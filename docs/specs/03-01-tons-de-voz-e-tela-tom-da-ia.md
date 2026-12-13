# Tons de voz e tela Tom da IA

**Fase:** 3 · Resposta automática com IA · **Situação:** entregue, em revisão (ponto 10 fechado: tons Formal e Descontraído, migração 0012) · **Necessita:** 01-03, 01-04, 02-02

## O que faz

Entrega a tela "Tom da IA". O *root* vê os tons pré-definidos, com o atual marcado, escolhe um e salva. As próximas respostas usam o novo tom; as já publicadas não mudam.

## O que não faz

- Criar ou editar tons pela tela: só a equipe altera os tons (`docs/data-model.md`).
- Definir quais são os tons e qual é o padrão: depende do cliente (ponto 10). Até lá, os tons provisórios de 01-02 são usados, e trocar por definitivos é só mudar a carga de tons.

## Concluído quando

- [x] O *root* vê a lista de tons, com o atual marcado, e salva outro.
- [x] Um estabelecimento sem escolha usa o tom padrão.
- [x] Se salvar falha, o tom anterior continua e a tela avisa.
- [x] Enquanto carrega, a lista aparece desativada.
- [x] O convidado não vê o item no menu, e quem abre o endereço direto recebe acesso negado, inclusive pela rota de gravação (FR-12).
- [x] Uma migração cria o tom padrão em `tons_de_voz`, para que o registro de estabelecimento (02-02) funcione em produção sem `npm run db:seed`; ela roda antes do deploy (decisão de Ivin, 2026-12-08).

## Testes

- **Integração:** salvar o tom como *root*; tentativa de salvar como convidado recusada no servidor.
- **Ponta a ponta:** UC-05 com o *root*; convidado recebe acesso negado.
- **Linhas do plano de testes:** T-012.

## Como é construído

- **Tom padrão por migração:** hoje só `db/seed.mjs` cria o tom padrão, e `registrarEstabelecimento` (`src/establishments/registro.ts`) falha sem ele; esta tarefa cria o tom padrão numa migração em `db/migrations/` (sem repetir se já existir, por causa do índice `tons_de_voz_um_padrao`), aplicada antes do deploy.

## Onde no código

Áreas planejadas: Aplicação web (`app/`), Estabelecimentos (`src/establishments/`).

## Vem de

UC-05, FR-05, FR-12.

## Resultado da entrega

**03-01 (issue #15), 2026-12-08.** Os seis itens concluídos, com os tons provisórios: quais tons existem e qual é o padrão ainda dependem do cliente (ponto 10).

- `db/migrations/0006_tons_de_voz_provisorios.sql`: cria "Cordial (provisório)", o padrão, e "Direto (provisório)", com os mesmos ids e nomes de `db/seed.mjs`. Não cria outro padrão se já houver um, e não repete. Trocar pelos tons definitivos é uma migração nova que muda nome e instrução desses ids. O registro de estabelecimento já funciona sem `npm run db:seed`.
- `src/establishments/tom.ts`: `listarTons` (padrão primeiro), `tomDoEstabelecimento` e `salvarTom`, que passa por `exigirAcesso(..., "root")`: convidado ou quem não tem acesso recebe `AcessoNegado` mesmo chamando a gravação direto (FR-12). Tom fora da lista é recusado e o anterior continua.
- Tela `/tom-da-ia` (`app/tom-da-ia/`): os tons em `EscolhaUnica`, com o atual marcado e o padrão descrito como tal, e o botão "Salvar". Enquanto salva, a lista e o botão ficam desativados ("Salvando…"); enquanto a tela carrega, `loading.tsx` mostra a lista desativada. Salvo, um aviso diz o tom novo e que as respostas já publicadas não mudam. Se salvar falha (inclusive erro de rede ou do servidor), a tela avisa e o tom anterior continua marcado.
- O convidado não vê "Tom da IA" no menu (01-03b) e, no endereço direto, vê "Acesso negado" com o caminho de volta ao Painel; a tela confere o papel no banco. Só a recusa de papel mostra "Acesso negado": um erro do banco vai à tela de erro.
- Um estabelecimento sem escolha usa o tom padrão: o registro (02-02) grava o padrão, que agora existe sempre.
- `db/seed.mjs` usa o tom padrão que existir, para não falhar num banco em que outro padrão já tenha sido criado.
- Testes: `tests/integration/tom-da-ia.test.ts` (tons da migração, salvar como *root*, convidado e sem acesso recusados, tom fora da lista, id malformado) e `tests/e2e/tom-da-ia.spec.ts` (UC-05 com a lista desativada enquanto salva, falha ao salvar, convidado sem o item e com acesso negado, axe). Os testes que criavam o próprio tom padrão passaram a usar o da migração.

**Tons do cliente, 2026-12-13 (ponto 10).** A migração `db/migrations/0012_tons_de_voz_do_cliente.sql` troca nome e instrução dos tons da 0006, pelos mesmos ids: "Cordial (provisório)" vira "Formal" (padrão) e "Direto (provisório)" vira "Descontraído". `db/seed.mjs` e os testes usam os nomes novos.

## Como testar

1. `npm run db:up` e `npm run db:migrate` (aplica a `0006`).
2. `npx vitest run --project integration tests/integration/tom-da-ia.test.ts`: 5 testes passam.
3. `npx playwright test tests/e2e/tom-da-ia.spec.ts`: 3 testes passam.
4. Manual: `npm run dev`, entrar como dono de um estabelecimento, abrir "Tom da IA", escolher "Descontraído" e salvar. Como convidado, o item não aparece e `/tom-da-ia` mostra "Acesso negado".
