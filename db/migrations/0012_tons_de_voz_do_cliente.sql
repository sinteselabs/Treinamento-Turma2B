-- Tons de voz definitivos (ponto 10, confirmado pelo cliente em 2026-12-13): um formal e
-- um descontraído, escolhidos pelo root conforme o perfil do estabelecimento (03-01).
-- Troca nome e instrução dos tons provisórios da 0006, pelos mesmos ids: quem já usava
-- "Cordial" passa a "Formal", e quem usava "Direto" passa a "Descontraído". O padrão
-- de um estabelecimento novo é o Formal.
update tons_de_voz
   set nome = 'Formal',
       instrucao = 'Escreva com cortesia e linguagem formal: trate o autor por "você" sem gírias, emojis ou exclamações em excesso. Agradeça, responda ao que foi dito e, se a avaliação for negativa, peça desculpas sem prometer o que o estabelecimento não pode cumprir.'
 where id = '00000000-0000-4000-8000-000000000003';

update tons_de_voz
   set nome = 'Descontraído',
       instrucao = 'Escreva de forma leve, calorosa e próxima, como numa conversa: frases curtas, linguagem do dia a dia e no máximo um emoji. Agradeça, responda ao que foi dito e, se a avaliação for negativa, mostre que se importa e peça desculpas sem tom de brincadeira.'
 where id = '00000000-0000-4000-8000-000000000004';

-- O Formal é o padrão, qualquer que fosse o padrão antes: primeiro tira o atual, depois
-- marca o novo (só um pode ser padrão). Sem os dois tons, a migração falha, em vez de
-- deixar os provisórios no lugar sem aviso.
update tons_de_voz set padrao = false
 where padrao and id <> '00000000-0000-4000-8000-000000000003';
update tons_de_voz set padrao = true
 where id = '00000000-0000-4000-8000-000000000003';
do $$
begin
  if (select count(*) from tons_de_voz
       where id in ('00000000-0000-4000-8000-000000000003',
                    '00000000-0000-4000-8000-000000000004')) <> 2 then
    raise exception 'tons 0003 e 0004 da migração 0006 não encontrados';
  end if;
end $$;
