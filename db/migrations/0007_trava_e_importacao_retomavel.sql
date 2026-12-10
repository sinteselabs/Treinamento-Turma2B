-- Revisão do #46 (#47): trava da recepção gravada no banco e importação que retoma de onde parou.

alter table estabelecimentos
  -- Até quando uma rodada da recepção está lendo o estabelecimento (02-04). Vencida ou vazia,
  -- está livre. Fica no banco, e não numa trava de sessão, porque o pooler do Supabase em
  -- modo transação pode trocar a conexão entre travar e destravar.
  add column lendo_ate timestamptz,
  -- Quando a importação dos últimos 90 dias começou (02-03): fixa o período entre rodadas.
  add column importacao_iniciada_em timestamptz,
  -- Próxima página do Google a importar; vazia ao começar ou ao terminar.
  add column importacao_pagina text;
