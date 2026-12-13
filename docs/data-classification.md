# Classificação de dados

**Projeto:** Mesa10 · **Versão:** 0.1 · **Data:** 2026-11-20

> **Em resumo:** o sistema guarda dado de três grupos: donos e convidados (nome e e-mail), autores de avaliações do Google (nome e o texto que escreveram, por 90 dias) e a credencial de acesso ao Google de cada estabelecimento. Nenhum é dado sensível pela lista da lei, mas o texto de uma avaliação é livre e pode conter qualquer coisa. Nome e e-mail do autor nunca vão para a IA.

## De quem são os dados

| De quem | O que é guardado | Para que é preciso | Por quanto tempo |
|---|---|---|---|
| Autor da avaliação | Nome | Trocar "[nome]" na resposta publicada | 90 dias a partir da data da avaliação |
| Autor da avaliação | Texto da avaliação e estrelas | Responder e calcular métricas | 90 dias a partir da data da avaliação |
| Autor da avaliação | E-mail | Não é preciso | Não é guardado: é descartado |
| Dono do estabelecimento e convidado | Nome e e-mail | Entrar no sistema, receber convite e administrar o acesso | Enquanto a conta existir (deduzido) |
| Dono do estabelecimento | Credencial de acesso ao Google | Ler as avaliações e publicar as respostas | Enquanto o estabelecimento estiver registrado |
| Dono do estabelecimento | Conexão com o Google em andamento: tokens do Google (cifrados) e o hash do `state` | Escolher o perfil a registrar depois de autorizar no Google (02-02, D-013) | Até 10 minutos; os tokens são apagados ao registrar ou ao falhar, e a linha vencida é apagada na próxima conexão |
| Dono do estabelecimento | Id do usuário Google que autorizou (`sub` do OpenID, sem e-mail nem nome) | Saber se excluir um estabelecimento revoga o acesso de outro (D-019) | Enquanto o estabelecimento estiver registrado |
| Dono do estabelecimento | Dados da assinatura e dos pagamentos | Cobrar e liberar o acesso | Não definido (ponto 13) |

## Quão sensível é cada um

| O que é guardado | Quão sensível | O que isso significa aqui |
|---|---|---|
| Nome do autor | Comum | Só o sistema o usa, para montar a resposta. Nunca vai à IA. |
| Texto da avaliação | Comum, mas livre | Vai à IA para a resposta ser escrita, sem nome nem e-mail. Pode conter dado pessoal que o autor escreveu (ponto 14). |
| Nome e e-mail de usuários | Comum | Só o próprio usuário e a equipe responsável os veem (deduzido) |
| Credencial do Google | Segredo | Nunca em tela, log ou resposta da IA. Como é protegida é decisão da arquitetura. |
| Tokens da conexão em andamento | Segredo | Mesma proteção da credencial: cifrados pela aplicação (D-010), nunca em tela, log, endereço ou resposta. O cookie leva só o id da conexão. |
| Id do usuário Google | Comum | Identifica a pessoa só para o Google; nunca em tela, log ou resposta da IA (D-019). |
| Dados de pagamento | Comum | Cartão fica com o intermediador (deduzido) |

Nada disso está na lista de dados sensíveis (saúde, raça, religião, política, sindicato, vida sexual, biometria, dado de criança). A lei brasileira foi consultada só pelo nome, não em detalhe (ver "A lei").

## Quem pode ver

| Quem | O que vê | Como entra |
|---|---|---|
| Dono do estabelecimento (*root*) | Métricas do estabelecimento e a lista de convidados dele | Conta no sistema |
| Convidado | Métricas do estabelecimento | Convite e conta |
| Dono do sistema e equipe | Assinaturas, pagamentos e acessos; se veem avaliações, ponto 8 | Interface administrativa |
| IA | O texto da avaliação e o tom, nunca nome nem e-mail | Chamada feita pelo sistema |

As métricas são números somados. O sistema não mostra a ninguém o nome do autor de uma avaliação (deduzido).

## O que o projeto faz sobre isso

- **Coletado:** o nome e o e-mail do usuário, na criação da conta. O autor da avaliação não entrega nada ao sistema: o dado vem do Google. O que o usuário é avisado na criação da conta não foi definido (ponto 15).
- **Apagado:** uma rotina diária (`/api/cron/retencao`, 05-02) apaga avaliações e respostas com mais de 90 dias e as conexões com o Google vencidas, e excluir a conta apaga nome e e-mail do banco do Mesa10; o e-mail continua no Supabase Auth (D-015). Excluir um estabelecimento apaga as avaliações, as respostas, a credencial, os acessos e os convites dele, e revoga a autorização no Google quando nenhum outro estabelecimento é do mesmo usuário Google (D-019; registros antigos, sem esse id, seguem a D-016). Os logs não levam nome de autor, e-mail (nem mascarado, D-017) nem token (05-02, `src/logs/limpeza.ts`). Sobram cópias em backups; por quanto tempo é decisão da arquitetura. Para a IA vai só o texto da avaliação, e o Google recebe a resposta publicada.
- **Pedido do titular:** o que o autor da avaliação ou o usuário pede (ver os dados, apagar) não foi definido pelo cliente (ponto 15). Para o usuário, apagar a conta remove nome e e-mail.
- **Vazamento:** não foi definido pelo cliente (ponto 15). A lei tem regras de comunicação de incidente, que não foram checadas em detalhe.

## A lei

O cliente trata o assunto como LGPD (Lei Geral de Proteção de Dados). O que ela exige deste projeto, em detalhe, não foi checado. Fica no plano de testes como item a verificar, junto com o ponto 15.

## Pontos em aberto

- 13: prazo de guarda de pagamentos e do que acontece com os estabelecimentos de uma conta apagada. Depende do cliente.
- 14: o texto da avaliação vai à IA e pode ter dado pessoal. Como tratar é decisão da arquitetura.
- 15: aviso ao usuário, pedidos de titulares e incidente. Depende do cliente e do dono do sistema.
