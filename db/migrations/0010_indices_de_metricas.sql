-- Índice das métricas do painel (04-01, NFR-04).

-- A consulta de até 90 dias filtra por estabelecimento e data e só conta estrelas e
-- respondidas: com essas colunas no índice, o banco não precisa abrir a tabela.
create index avaliacoes_para_metricas on avaliacoes (estabelecimento_id, data)
  include (estrelas, situacao, respondida_pelo_dono);

-- Mesmas colunas de busca: o índice novo faz o papel do antigo.
drop index avaliacoes_por_data;
