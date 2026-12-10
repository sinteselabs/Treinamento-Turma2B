-- Teto de custo de IA (03-04, #19): quando a equipe foi avisada, uma vez por mês.

alter table uso_ia
  -- O uso do mês chegou a 80% do teto.
  add column aviso_80_em timestamptz,
  -- O teto foi atingido: nenhuma nova chamada ao modelo até a virada do mês.
  add column aviso_teto_em timestamptz;
