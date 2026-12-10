-- Fila de geração de respostas com IA (03-02, #17) e uso de IA do mês em tokens.

alter table avaliacoes
  -- Tentativas de gerar a resposta que falharam (sem resposta, demora ou saída reprovada).
  add column ia_tentativas smallint not null default 0 check (ia_tentativas >= 0),
  -- Antes disso a avaliação não é tentada de novo (espera crescente).
  add column ia_proxima_tentativa timestamptz,
  -- Enquanto uma geração está em curso, até quando ela segura a avaliação. Vencida ou
  -- vazia, está livre: duas rodadas nunca pedem ao modelo a mesma avaliação ao mesmo tempo.
  add column ia_gerando_ate timestamptz;

-- A fila: pendentes, das mais antigas para as mais novas.
create index avaliacoes_pendentes on avaliacoes (data) where situacao = 'pendente';

alter table uso_ia
  add column tokens_entrada bigint not null default 0 check (tokens_entrada >= 0),
  add column tokens_saida bigint not null default 0 check (tokens_saida >= 0),
  add column chamadas integer not null default 0 check (chamadas >= 0);
