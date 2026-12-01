begin;

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

select vault.create_secret(
 replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),
 'restart_retreat_push_self_test_scheduler'
) where not exists (select 1 from vault.secrets where name='restart_retreat_push_self_test_scheduler');

create function public.restart_push_worker_authorized(p_token text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists (
  select 1 from vault.decrypted_secrets
  where name='restart_retreat_push_self_test_scheduler' and decrypted_secret=p_token
 )
$$;
revoke all on function public.restart_push_worker_authorized(text) from public,anon,authenticated;
grant execute on function public.restart_push_worker_authorized(text) to service_role;

select cron.schedule('restart-retreat-push-self-test','* * * * *',$cron$
 select net.http_post(
  url:='https://lpsudmemxqkywkpixgae.supabase.co/functions/v1/restart-retreat-push',
  headers:=jsonb_build_object('content-type','application/json','x-restart-worker',
   (select decrypted_secret from vault.decrypted_secrets where name='restart_retreat_push_self_test_scheduler')),
  body:='{}'::jsonb,
  timeout_milliseconds:=18000
 )
$cron$);

commit;
