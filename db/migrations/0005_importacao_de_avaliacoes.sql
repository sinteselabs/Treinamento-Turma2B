-- Importação inicial de avaliações (02-03) e hora da última atualização (docs/data-model.md).

-- Se a avaliação já tinha resposta do dono no Google quando entrou.
alter table avaliacoes
  add column respondida_pelo_dono boolean not null default false;

alter table estabelecimentos
  -- Última leitura bem-sucedida das avaliações no Google, mostrada pelo Painel.
  add column ultima_atualizacao timestamptz,
  -- Fim da importação dos últimos 90 dias; vazio enquanto não terminou (pode continuar depois).
  add column importacao_concluida_em timestamptz,
  -- Avaliações que o Google listou no período e que não ficaram guardadas.
  add column importacao_diferenca integer check (importacao_diferenca >= 0);
