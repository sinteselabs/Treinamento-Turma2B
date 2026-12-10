-- Tons de voz da primeira versão (03-01). Sem um tom padrão, o registro de estabelecimento
-- (02-02) falha; antes desta migração, só `npm run db:seed` o criava (decisão de Ivin,
-- 2026-12-08). Os tons são PROVISÓRIOS: os definitivos dependem do cliente (ponto 10).
-- Trocar é escrever uma migração nova que muda nome e instrução destes ids.
-- Mesmos ids e nomes de db/seed.mjs; nada se repete se já existir.
insert into tons_de_voz (id, nome, instrucao, padrao)
select '00000000-0000-4000-8000-000000000003', 'Cordial (provisório)',
       'Responda com cordialidade.', true
 where not exists (select 1 from tons_de_voz where padrao)
on conflict do nothing;

insert into tons_de_voz (id, nome, instrucao, padrao)
values ('00000000-0000-4000-8000-000000000004', 'Direto (provisório)',
        'Responda de forma breve.', false)
on conflict do nothing;
