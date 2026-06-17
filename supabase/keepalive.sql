-- Keepalive para o free tier do Supabase
-- ----------------------------------------
-- O projeto é pausado após 7 dias de inatividade. Como o site usa apenas
-- localStorage e não gera tráfego para a BD, é preciso uma atividade
-- periódica. Esta função insere uma linha e limpa as antigas numa só
-- chamada (atividade de ESCRITA real), sendo disparada 1x/dia por um
-- gatilho externo:
--   - .github/workflows/keepalive.yml (POST /rest/v1/rpc/keepalive_ping)
--   - ou um cron externo (ex.: cron-job.org)
--
-- NOTA: o agendamento NÃO pode viver dentro da BD (pg_cron), porque uma BD
-- pausada não tem compute para se auto-acordar. O gatilho tem de ser externo.
--
-- Correr uma vez no Supabase -> SQL Editor.

-- Tabela mínima só para o keepalive
create table if not exists public.keepalive (
  id bigint generated always as identity primary key,
  pinged_at timestamptz default now()
);

-- Função que insere uma linha e limpa as antigas, tudo numa chamada
create or replace function public.keepalive_ping()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.keepalive (pinged_at) values (now());
  delete from public.keepalive where pinged_at < now() - interval '1 hour';
end;
$$;

-- Permite que a anon key chame a função via REST (POST /rest/v1/rpc/keepalive_ping)
grant execute on function public.keepalive_ping() to anon;
