-- Supabase manages pg_net's grants. Do not rely on revoking the extension owner's
-- grants. Never put any reusable credential in the request queue. A wake is a
-- single-use, 2-minute capability for dispatching only pre-authorized owner jobs.
create table restart_private.owner_inquiry_push_worker_tokens(
 digest text primary key check(digest ~ '^[a-f0-9]{64}$'),
 expires_at timestamptz not null,
 consumed_at timestamptz
);
alter table restart_private.owner_inquiry_push_worker_tokens enable row level security;
revoke all on restart_private.owner_inquiry_push_worker_tokens from public,anon,authenticated;

create or replace function restart_private.wake_owner_inquiry_push()
returns void language plpgsql security definer set search_path='' as $$
declare token text;
begin
 if not exists(select 1 from restart_private.push_deliveries d join restart_private.push_jobs j on j.id=d.job_id
  where j.audience='owner_inquiry' and not j.cancelled and d.status in ('queued','sending')
   and d.attempt<4 and d.next_attempt<=now() and j.due_at>now()-interval '1 day') then return; end if;
 update restart_private.owner_inquiry_push_wake set last_wake=now()
 where singleton and last_wake<now()-interval '8 seconds';
 if not found then return; end if;
 token:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
 delete from restart_private.owner_inquiry_push_worker_tokens where expires_at<now()-interval '5 minutes';
 insert into restart_private.owner_inquiry_push_worker_tokens(digest,expires_at)
 values(encode(sha256(convert_to(token,'UTF8')),'hex'),now()+interval '2 minutes');
 perform net.http_post(url:='https://lpsudmemxqkywkpixgae.supabase.co/functions/v1/restart-owner-inquiry-push',
  headers:=jsonb_build_object('content-type','application/json','x-restart-inquiry-worker',token),
  body:='{}'::jsonb,timeout_milliseconds:=12000);
exception when others then
 raise warning 'Owner inquiry push wake unavailable (SQLSTATE %)',sqlstate;
end$$;

create or replace function public.restart_owner_inquiry_worker_authorized(p_token text)
returns boolean language plpgsql volatile security definer set search_path='' as $$
begin
 if p_token is null or p_token !~ '^[a-f0-9]{64}$' then return false; end if;
 update restart_private.owner_inquiry_push_worker_tokens set consumed_at=now()
 where digest=encode(sha256(convert_to(p_token,'UTF8')),'hex')
   and expires_at>now() and consumed_at is null;
 return found;
end$$;
revoke all on function public.restart_owner_inquiry_worker_authorized(text) from public,anon,authenticated;
grant execute on function public.restart_owner_inquiry_worker_authorized(text) to service_role;
