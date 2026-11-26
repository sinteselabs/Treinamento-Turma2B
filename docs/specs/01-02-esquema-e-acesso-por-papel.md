# Esquema do banco e acesso por papel

**Fase:** 1 · Fundação · **Situação:** não iniciada · **Necessita:** 01-01

## O que faz

Cria as tabelas da primeira versão, seguindo `docs/data-model.md`, com as regras que o banco consegue garantir sozinho, e a função única que decide se um usuário pode ver ou mudar algo de um estabelecimento. A partir daqui, toda rota que lê ou grava dados de um estabelecimento passa por essa função.

## O que não faz

- Assinatura e pagamento: próxima versão (D-006).
- Telas: ficam nas tarefas de cada tela.
- O texto dos tons de voz: depende do cliente (ponto 10). Aqui entram só tons provisórios para desenvolvimento.

## Concluído quando

- [ ] Existem as tabelas de usuário, estabelecimento, acesso, convite, credencial do Google, tom de voz, avaliação, resposta e uso de IA, com uma migração versionada.
- [ ] O banco recusa: um perfil do Google registrado duas vezes; a mesma avaliação do Google duas vezes no mesmo estabelecimento; duas respostas para a mesma avaliação; dois acessos para o mesmo par usuário e estabelecimento; um estabelecimento com mais de um *root*.
- [ ] A credencial do Google é guardada cifrada, com a chave lida de variável de ambiente, e nunca volta em texto aberto por nenhuma consulta de tela.
- [ ] A tabela de avaliação não tem campo para e-mail do autor.
- [ ] Existe uma função de autorização (por exemplo `exigirAcesso(usuario, estabelecimento, papel)`) que nega quem não tem acesso e nega ao convidado o que é só do *root*.
- [ ] Uma carga de dados de desenvolvimento cria um dono, um convidado, dois estabelecimentos e avaliações de exemplo, sem dados reais.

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

A escrever na entrega.

## Como testar

A escrever na entrega.
