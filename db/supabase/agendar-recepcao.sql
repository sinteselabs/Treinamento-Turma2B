-- Agenda a recepção periódica (02-04) a cada 15 minutos pelo pg_cron + pg_net do Supabase
-- (D-018). O Cron da Vercel no plano Hobby só roda uma vez por dia.
--
-- Fica fora de db/migrations/ porque o PostgreSQL local e o da Verificação não têm essas
-- extensões. Rode uma vez por ambiente no SQL Editor do Supabase (passo a passo em
-- docs/deploy.md, "Agendar a recepção"). Pode rodar de novo: o agendamento com o mesmo
-- nome é substituído.
--
-- Nenhum segredo neste arquivo. Antes, grave no Vault do Supabase (SQL Editor ou painel
-- Project Settings > Vault), trocando os valores entre <>:
--
--   select vault.create_secret('<https://dominio-de-producao>', 'mesa10_origem',
--     'Origem do Mesa10, sem barra no fim');
--   select vault.create_secret('<o mesmo CRON_SECRET da Vercel>', 'mesa10_cron_secret',
--     'Segredo do agendador');
--
-- Para trocar um valor depois: select vault.update_secret(id, '<novo valor>') com o id de
-- select id, name from vault.secrets.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'mesa10-recepcao',
  '*/15 * * * *',
  $agenda$
  select net.http_get(
    url := (
      select decrypted_secret from vault.decrypted_secrets where name = 'mesa10_origem'
    ) || '/api/cron/recepcao',
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets where name = 'mesa10_cron_secret'
      )
    ),
    -- O mesmo limite da rota (maxDuration = 60 em app/api/cron/recepcao/route.ts).
    timeout_milliseconds := 60000
  );
  $agenda$
);

-- Conferir:
--   select jobid, jobname, schedule, active from cron.job where jobname = 'mesa10-recepcao';
--   select status, return_message, start_time from cron.job_run_details
--     where jobid = (select jobid from cron.job where jobname = 'mesa10-recepcao')
--     order by start_time desc limit 5;
--   select status_code, created from net._http_response order by created desc limit 5;
--     (200 é a rodada feita; 401 é o segredo do Vault diferente do CRON_SECRET da Vercel)

-- ---------------------------------------------------------------------------------------
-- Desfazer (rode só estas linhas, sem o comentário, quando quiser parar o agendamento):
--
--   select cron.unschedule('mesa10-recepcao');
--
-- E, se não for mais usar, apague os segredos do Vault:
--
--   delete from vault.secrets where name in ('mesa10_origem', 'mesa10_cron_secret');
--
-- As extensões pg_cron e pg_net podem ficar ligadas; desligue no painel (Database >
-- Extensions) só se nada mais as usar.
