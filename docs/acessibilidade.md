# Revisão de acessibilidade

> **Em resumo:** todas as telas do MVP foram revisadas contra a WCAG 2.2 AA (T-007, issue #29), a 1280 e a 360 px. O teste `tests/e2e/acessibilidade.spec.ts` repete a revisão a cada `npm test`. Foram corrigidas duas falhas: telas públicas sem as regiões da página e o foco que se perdia depois de enviar um formulário. Falta a conferência com leitor de tela real (roteiro no fim).

Data: 2026-12-13. Tarefa: 05-03 c.

## O que o teste confere em cada tela

Nas duas larguras (1280 e 360 px), em `revisar()` do spec:

| Conferência | Como | Critérios |
|---|---|---|
| Axe | `@axe-core/playwright` com as regras `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` e `wcag22aa`, sem violações | vários |
| Teclado | Tab a partir do começo da página: alcança cada controle uma vez, na ordem do documento; a próxima parada está abaixo ou à direita na mesma linha; o foco tem contorno visível e fica na janela; o Tab termina saindo da página | 2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11 |
| Menu no celular | Enter e Espaço abrem o botão "Menu", Escape fecha e devolve o foco; aberto, o Tab passa pelos itens até sair | 2.1.1, 2.4.3 |
| Rolagem lateral | a 360 px, a página não é mais larga que a janela | 1.4.10 |
| Árvore de acessibilidade | `ariaSnapshot()` da página: um único `h1`, uma região `banner`, uma `main`, uma `navigation` quando a tela tem para onde ir, e todo campo (texto, lista, caixa de marcar, rádio) com nome | 1.3.1, 2.4.6, 4.1.2 |

Em cada tela, o teste também aciona pelo teclado o que importa nela (Enter em links e botões, Espaço em botões e caixas de marcar, setas nos grupos de rádio), confere que os erros chegam como `role="alert"`, os sucessos como `role="status"`, e que os estados de envio são anunciados (`aria-busy` e o texto do botão). Para ver o estado de envio, o teste segura a requisição POST da ação do servidor até conferir a tela.

O campo de data nativo (Painel) tem uma parada de Tab por parte (dia, mês e ano): o teste conta o campo como uma parada só.

## Tela por tela

| Tela | Teclado | Árvore e anúncios | Corrigido |
|---|---|---|---|
| Página inicial (`/`) | Tab: logo, Entrar, Criar conta; Enter em Entrar abre Entrar | `h1` "Mesa10", banner, navigation "Acesso", main | Não tinha banner nem navegação, só o `h1` (59e7bbb). Ganhou os links Entrar e Criar conta e uma frase sobre o Mesa10 |
| Entrar e Criar conta (`/entrar`) | Tab: logo, abas Entrar e Criar conta, campos, botão, link da caixa simulada; Enter num campo envia; Espaço no botão envia | `h1` muda com a aba; abas numa navigation com `aria-current`; erro em `role="alert"` ligado ao campo por `aria-describedby`; `aria-busy` e "Enviando…" no envio; "Confira seu e-mail" em `role="status"` | Sem banner (59e7bbb). Com erro, o formulário voltava e o foco caía no começo da página; com sucesso, o botão sumia com o formulário. Agora o foco vai ao primeiro campo com erro ou à mensagem "Confira seu e-mail" (0ae95ea) |
| Caixa de entrada simulada (`/dev/caixa-de-entrada`) | Tab: logo, Entrar, Criar conta, um link por mensagem; Enter no link entra | `h1`, banner, navigation, lista de mensagens | Sem banner nem navegação (59e7bbb) |
| Registrar estabelecimento (`/estabelecimentos/novo`) | Tab: pular para o conteúdo, logo, menu, "Conectar com o Google"; Enter conecta | `h1`, regiões da estrutura interna; "Conectando ao Google…" com o botão desativado no envio | Nada a corrigir |
| Consentimento do Google simulado (`/dev/google/consentimento`) | Tab: logo, Permitir, Negar; Espaço em Permitir volta com os perfis | `h1`, banner, main | Sem banner (59e7bbb) |
| Escolha do perfil (`/estabelecimentos/novo`, de volta do Google) | o grupo de rádios é uma parada; as setas trocam o perfil | rádios com nome, grupo com legenda | Nada a corrigir |
| Painel (`/painel`) | primeiro Tab mostra "Pular para o conteúdo" e Enter leva o foco ao conteúdo; setas trocam o período; Enter em Aplicar envia; "Ver os dados em tabela" alcançável | `h1`, cartões, gráfico com tabela; período inválido em `role="alert"` com `aria-invalid` nas datas; carregamento em `role="status"` com "Carregando as métricas…" (teste unitário) | Nada a corrigir |
| Tom da IA (`/tom-da-ia`) | setas trocam o tom; Espaço em Salvar salva | `aria-busy` na lista e "Salvando…" no envio; "Tom salvo" em `role="status"`; carregamento da tela com `aria-busy` e "Carregando os tons…" (teste unitário) | O foco caía no começo da página depois de salvar; agora vai ao aviso "Tom salvo" ou ao erro (0ae95ea) |
| Convites (`/convites`) | Enter no campo envia; "Reenviar" alcançável em cada pendente | erro (o próprio e-mail) em `role="alert"` ligado ao campo; "Convite enviado" em `role="status"`; "Reenviar" com o e-mail no nome | O foco caía no começo da página depois de enviar; agora vai ao campo com erro ou ao aviso de envio (0ae95ea) |
| Aceitar convite (`/convites/aceitar/situacao`) | Enter no campo "Seu nome" envia | `h1` "Convite", banner, main; nome vazio em `role="alert"`; link inválido explicado em texto | Sem banner (59e7bbb); foco no campo com erro ou no aviso (0ae95ea) |
| Minha conta (`/conta`) | Espaço marca a confirmação; Enter exclui; sem a confirmação, o navegador recusa o envio | `h1`, seções com `h2`, lista de dados (`dl`); "Estabelecimento excluído" em `role="status"` | Com erro do servidor, o foco agora vai à mensagem (0ae95ea) |
| Acesso negado (convidado em `/tom-da-ia` ou `/convites`) | Tab chega a "Voltar ao Painel"; Enter volta | `h1` "Acesso negado", motivo e caminho de volta em texto | Nada a corrigir |

As vitrines `/design-system` e `/design-system/estrutura` têm os próprios testes (`design-system.spec.ts` e `estrutura.spec.ts`) e não entram nesta revisão. As rotas `/auth/confirmar`, `/google/retorno` e `/convites/aceitar` só redirecionam: não têm tela.

## Peças novas

- `src/ui/EstruturaPublica.tsx` (e `.module.css`): topo com a logo (banner), navegação opcional e conteúdo (main) das telas sem o menu interno. `LINKS_DE_ACESSO` são os links Entrar e Criar conta.
- `src/ui/foco.ts`: `useFocoNoResultado(versao)`, que leva o foco ao resultado de cada envio de formulário (primeiro campo com erro, erro geral ou aviso de sucesso). Não é exportada por `src/ui/index.ts` porque só vale em componente de cliente.

## O que ficou de fora

- Durante o carregamento do Tom da IA (`app/tom-da-ia/loading.tsx`), a tela não tem o topo nem o menu, só o conteúdo, até a página chegar. É passageiro e anunciado ("Carregando os tons…"), mas a estrutura interna depende dos estabelecimentos do usuário, que só a página lê.
- A página de erro 404 é a padrão do Next, sem o topo do Mesa10.
- O teste roda só no Chromium. Firefox e Safari não foram conferidos.
- Zoom de 200% e texto ampliado não são automatizados: a largura de 360 px cobre a maior parte (1.4.10), mas não substitui a conferência.

## Conferência com leitor de tela real

A árvore de acessibilidade é o que o leitor de tela recebe, mas a forma como cada leitor anuncia (ordem, repetição, o que é lido ao mudar de tela) só se confirma com ele. Uma pessoa faz este roteiro com **NVDA e Firefox ou Chrome no Windows** e com **VoiceOver e Safari no iPhone**, no ambiente de teste. Leva cerca de 30 minutos por leitor.

1. **Início e Entrar.** Abra a página inicial e navegue por regiões (NVDA: D; VoiceOver: rotor em "Pontos de referência"). Deve haver topo, navegação "Acesso" e conteúdo. Vá a Criar conta e envie sem preencher: o leitor deve ler o erro e o foco ficar no campo Nome, com o erro lido como descrição. Preencha e envie: deve ler "Confira seu e-mail" sem você mexer.
2. **Títulos.** Em cada tela, liste os títulos (NVDA: Insert+F7; VoiceOver: rotor em "Títulos"): um só de nível 1, com o nome da tela.
3. **Menu no celular (VoiceOver).** Numa tela interna, o botão "Menu" deve ser lido como "recolhido" e, tocado, "expandido", com os itens logo depois. O item da tela atual deve ser lido como "página atual".
4. **Painel.** Troque o período: o grupo deve ser lido como "Período" e cada opção como botão de opção, com "marcado". Ponha uma data final antes da inicial e aplique: o erro deve ser lido. Abra "Ver os dados em tabela" e navegue pela tabela (NVDA: Ctrl+Alt+setas).
5. **Tom da IA.** Escolha outro tom e salve: deve ler "Tom salvo: …" uma vez, sem repetir.
6. **Convites.** Convide o próprio e-mail: deve ler o erro. Convide outro: deve ler "Convite enviado para …". Em "Reenviar", o leitor deve dizer para qual e-mail.
7. **Minha conta.** A caixa "Entendo que…" deve ser lida inteira, com o estado. O botão "Excluir minha conta" deve dizer o que exclui.
8. **Acesso negado.** Como convidado, abra Tom da IA: deve ler "Acesso negado", o motivo e o link de volta.

Anote o que for lido de forma estranha (repetido, fora de ordem ou faltando) com a tela, o leitor e o navegador, e abra uma issue.
