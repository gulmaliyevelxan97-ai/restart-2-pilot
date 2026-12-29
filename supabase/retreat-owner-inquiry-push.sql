-- Personal notifications for new public applications. Reuses the authenticated cabinet's
-- device registration, VAPID key, inbox and delivery records; never guest broadcast devices.
-- pg_net and pg_cron are installed separately before this migration.
-- The new extensions' request queue contains a private worker token: deny all ordinary roles.
revoke all on schema net, cron from public, anon, authenticated;
revoke all on all tables in schema net, cron from public, anon, authenticated;
revoke all on all sequences in schema net, cron from public, anon, authenticated;
revoke all on all functions in schema net, cron from public, anon, authenticated;

create table restart_private.owner_inquiry_push (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 device_id uuid not null references restart_private.push_devices(id) on delete cascade,
 enabled_at timestamptz not null default now(),
 enabled boolean not null default true
);
alter table restart_private.owner_inquiry_push enable row level security;
revoke all on restart_private.owner_inquiry_push from public,anon,authenticated;

create table restart_private.owner_inquiry_push_wake (
 singleton boolean primary key default true check(singleton),
 last_wake timestamptz not null default '-infinity'
);
alter table restart_private.owner_inquiry_push_wake enable row level security;
revoke all on restart_private.owner_inquiry_push_wake from public,anon,authenticated;
insert into restart_private.owner_inquiry_push_wake(singleton) values(true);

-- Only auto-select when the authorized founder has exactly one opted-in, active device.
insert into restart_private.owner_inquiry_push(owner_id,device_id)
select d.user_id,d.id from restart_private.push_devices d
where d.enabled and 'retreat'=any(d.categories)
 and exists(select 1 from public.restart_school_roles r where r.role='owner' and r.user_id=d.user_id)
 and (select count(*) from restart_private.push_devices e
      where e.user_id=d.user_id and e.enabled and 'retreat'=any(e.categories))=1;

do $$begin
 if not exists(select 1 from vault.secrets where name='restart_owner_inquiry_worker') then
  perform vault.create_secret(replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-',''),
   'restart_owner_inquiry_worker','Dedicated worker authentication; not a project API key.');
 end if;
end$$;

create function restart_private.wake_owner_inquiry_push()
returns void language plpgsql security definer set search_path='' as $$
declare token text;
begin
 -- Debounce immediate wake-ups; the cron safety net handles the remaining queue.
 if not exists(select 1 from restart_private.push_deliveries d join restart_private.push_jobs j on j.id=d.job_id
  where j.audience='owner_inquiry' and not j.cancelled and d.status in ('queued','sending')
   and d.attempt<4 and d.next_attempt<=now() and j.due_at>now()-interval '1 day') then return; end if;
 update restart_private.owner_inquiry_push_wake set last_wake=now()
 where singleton and last_wake<now()-interval '8 seconds';
 if not found then return; end if;
 select decrypted_secret into token from vault.decrypted_secrets where name='restart_owner_inquiry_worker';
 if token is null then return; end if;
 perform net.http_post(url:='https://lpsudmemxqkywkpixgae.supabase.co/functions/v1/restart-owner-inquiry-push',
  headers:=jsonb_build_object('content-type','application/json','x-restart-inquiry-worker',token),
  body:='{}'::jsonb,timeout_milliseconds:=12000);
exception when others then
 -- A switch-off or network problem must never stop a valid application.
 raise warning 'Owner inquiry push wake unavailable (SQLSTATE %)',sqlstate;
end$$;
revoke all on function restart_private.wake_owner_inquiry_push() from public,anon,authenticated;

create function restart_private.enqueue_owner_inquiry_push(p_id uuid,p_test boolean default false,p_owner uuid default null)
returns void language plpgsql security definer set search_path='' as $$
begin
 insert into restart_private.push_jobs(owner_id,nonce,audience,category,title,body,target,due_at)
 select s.owner_id,p_id,'owner_inquiry','retreat',
  case when p_test then 'Проверка уведомлений' else 'Новая заявка на RESTART RETREAT' end,
  case when p_test then 'Тестовое уведомление. Новая заявка не создавалась.'
       else 'Новый участник ожидает подтверждения. Откройте раздел заявок.' end,
  'inquiries',now()
 from restart_private.owner_inquiry_push s
 join restart_private.push_devices d on d.id=s.device_id and d.user_id=s.owner_id
 where s.enabled and d.enabled and 'retreat'=any(d.categories)
 and exists(select 1 from public.restart_school_roles r where r.user_id=s.owner_id and r.role='owner')
 and (p_test and s.owner_id=p_owner or not p_test and exists(
  select 1 from public.restart_retreat_inquiries i where i.id=p_id and i.created_at>=s.enabled_at
   and i.status='pending' and i.created_at>now()-interval '1 day'))
 on conflict(owner_id,nonce) do nothing;

 insert into restart_private.push_deliveries(job_id,device_id,recipient_id)
 select j.id,s.device_id,s.owner_id from restart_private.push_jobs j
 join restart_private.owner_inquiry_push s on s.owner_id=j.owner_id
 join restart_private.push_devices d on d.id=s.device_id and d.user_id=s.owner_id
 where j.nonce=p_id and j.audience='owner_inquiry' and s.enabled and d.enabled and 'retreat'=any(d.categories)
 and exists(select 1 from public.restart_school_roles r where r.user_id=s.owner_id and r.role='owner')
 and j.due_at>=s.enabled_at and j.due_at>now()-interval '1 day'
 and not exists(select 1 from restart_private.push_deliveries x where x.job_id=j.id)
 on conflict do nothing;
end$$;
revoke all on function restart_private.enqueue_owner_inquiry_push(uuid,boolean,uuid) from public,anon,authenticated;

create function restart_private.owner_inquiry_push_trigger()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform restart_private.enqueue_owner_inquiry_push(new.id);
 perform restart_private.wake_owner_inquiry_push();
 return new;
exception when others then
 raise warning 'Owner inquiry push queue unavailable (SQLSTATE %)',sqlstate;
 return new;
end$$;
revoke all on function restart_private.owner_inquiry_push_trigger() from public,anon,authenticated;
create trigger restart_owner_inquiry_push_after_insert after insert on public.restart_retreat_inquiries
 for each row execute function restart_private.owner_inquiry_push_trigger();

create function restart_private.reconcile_owner_inquiry_push()
returns void language plpgsql security definer set search_path='' as $$
declare item uuid;
begin
 -- Recover rare enqueue failures. Historic inquiries before opt-in are never sent.
 for item in select i.id from public.restart_retreat_inquiries i
 where i.status='pending' and i.created_at>now()-interval '1 day'
 and exists(select 1 from restart_private.owner_inquiry_push s
  join restart_private.push_devices v on v.id=s.device_id and v.user_id=s.owner_id
  where s.enabled and v.enabled and 'retreat'=any(v.categories) and i.created_at>=s.enabled_at
  and exists(select 1 from public.restart_school_roles r where r.user_id=s.owner_id and r.role='owner')
  and not exists(select 1 from restart_private.push_jobs j where j.audience='owner_inquiry' and j.owner_id=s.owner_id and j.nonce=i.id))
 order by i.created_at limit 50
 loop perform restart_private.enqueue_owner_inquiry_push(item); end loop;
 update restart_private.push_deliveries d set status='cancelled'
 from restart_private.push_jobs j where j.id=d.job_id and j.audience='owner_inquiry'
 and d.status in ('queued','sending') and (j.cancelled or j.due_at<=now()-interval '1 day' or not exists(
  select 1 from restart_private.owner_inquiry_push s join restart_private.push_devices v
  on v.id=s.device_id and v.user_id=s.owner_id
  where s.owner_id=j.owner_id and s.device_id=d.device_id and d.recipient_id=s.owner_id
  and s.enabled and v.enabled and 'retreat'=any(v.categories)
  and exists(select 1 from public.restart_school_roles r where r.user_id=s.owner_id and r.role='owner')));
 update restart_private.push_deliveries d set status='failed'
 from restart_private.push_jobs j where j.id=d.job_id and j.audience='owner_inquiry'
 and d.status='sending' and d.attempt>=4 and d.next_attempt<=now();
 perform restart_private.wake_owner_inquiry_push();
end$$;
revoke all on function restart_private.reconcile_owner_inquiry_push() from public,anon,authenticated;

create function public.restart_owner_inquiry_worker_authorized(p_token text)
returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(p_token ~ '^[a-f0-9]{64}$' and exists(
  select 1 from vault.decrypted_secrets where name='restart_owner_inquiry_worker'
  and sha256(convert_to(decrypted_secret,'UTF8'))=sha256(convert_to(p_token,'UTF8'))),false)
$$;
revoke all on function public.restart_owner_inquiry_worker_authorized(text) from public,anon,authenticated;
grant execute on function public.restart_owner_inquiry_worker_authorized(text) to service_role;

create function public.restart_owner_inquiry_push_claim()
returns table(job_id uuid,device_id uuid,attempt integer,endpoint text,p256dh text,client_auth text,lang text,is_test boolean)
language sql security definer set search_path='' as $$
 with picked as (
 select d.job_id,d.device_id from restart_private.push_deliveries d
 join restart_private.push_jobs j on j.id=d.job_id
 join restart_private.owner_inquiry_push s on s.owner_id=j.owner_id and s.device_id=d.device_id
 join restart_private.push_devices v on v.id=d.device_id and v.user_id=s.owner_id
 where j.audience='owner_inquiry' and j.target='inquiries' and j.category='retreat'
  and s.enabled and v.enabled and 'retreat'=any(v.categories) and d.recipient_id=s.owner_id
  and exists(select 1 from public.restart_school_roles r where r.user_id=s.owner_id and r.role='owner')
  and not j.cancelled and j.due_at<=now() and j.due_at>now()-interval '1 day'
  and d.next_attempt<=now() and d.status in ('queued','sending') and d.attempt<4
 order by d.next_attempt,d.job_id limit 10 for update of d skip locked
 ), claimed as (
 update restart_private.push_deliveries d set status='sending',attempt=d.attempt+1,next_attempt=now()+interval '5 minutes'
 from picked p where d.job_id=p.job_id and d.device_id=p.device_id
 returning d.job_id,d.device_id,d.attempt
 )
 select c.job_id,c.device_id,c.attempt,v.endpoint,v.p256dh,v.client_auth,v.lang,
  j.title='Проверка уведомлений'
 from claimed c join restart_private.push_devices v on v.id=c.device_id
 join restart_private.push_jobs j on j.id=c.job_id
$$;
revoke all on function public.restart_owner_inquiry_push_claim() from public,anon,authenticated;
grant execute on function public.restart_owner_inquiry_push_claim() to service_role;

-- An authenticated owner may check current status, bind their own already registered
-- device, pause alerts, or send a single rate-limited personal test. No endpoint is returned.
create function restart_private.owner_inquiry_push_control(p_action text,p_endpoint text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); chosen uuid; s restart_private.owner_inquiry_push%rowtype; last record; test_id uuid;
begin
 if actor is null or not public.restart_push_owner() then raise exception 'owner only' using errcode='42501'; end if;
 if p_action not in ('status','enable','disable','test') then raise exception 'action' using errcode='22023'; end if;
 if p_endpoint is not null then
  select v.id into chosen from restart_private.push_devices v
  where v.user_id=actor and v.endpoint=p_endpoint and v.enabled and 'retreat'=any(v.categories);
 end if;
 if p_action='enable' then
  if chosen is null then raise exception 'connect device first' using errcode='22023'; end if;
  insert into restart_private.owner_inquiry_push(owner_id,device_id) values(actor,chosen)
  on conflict(owner_id) do update set device_id=excluded.device_id,enabled=true,
   enabled_at=case when restart_private.owner_inquiry_push.enabled and restart_private.owner_inquiry_push.device_id=excluded.device_id
    then restart_private.owner_inquiry_push.enabled_at else now() end;
 elsif p_action='disable' then
  update restart_private.owner_inquiry_push set enabled=false where owner_id=actor;
 end if;
 select * into s from restart_private.owner_inquiry_push where owner_id=actor;
 if p_action='test' then
  if not coalesce(s.enabled,false) or s.device_id is distinct from chosen then
    raise exception 'activate alerts on this device first' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text,20261229));
  if exists(select 1 from restart_private.push_jobs j where j.owner_id=actor and j.audience='owner_inquiry'
    and j.title='Проверка уведомлений' and j.created_at>now()-interval '1 minute') then
    raise exception 'one test per minute' using errcode='22023';
  end if;
  test_id:=gen_random_uuid();
  perform restart_private.enqueue_owner_inquiry_push(test_id,true,actor);
  perform restart_private.wake_owner_inquiry_push();
 end if;
 select j.title,d.status,j.created_at into last from restart_private.push_jobs j
 join restart_private.push_deliveries d on d.job_id=j.id
 where j.owner_id=actor and j.audience='owner_inquiry' order by j.created_at desc limit 1;
 return jsonb_build_object(
 'enabled',coalesce(s.enabled and exists(select 1 from restart_private.push_devices v
 where v.id=s.device_id and v.user_id=actor and v.enabled and 'retreat'=any(v.categories)),false),
 'this_device',coalesce(s.enabled and s.device_id=chosen,false),
 'device_ready',chosen is not null,'last_status',last.status,'last_at',last.created_at);
end$$;
revoke all on function restart_private.owner_inquiry_push_control(text,text) from public,anon,authenticated;
grant execute on function restart_private.owner_inquiry_push_control(text,text) to authenticated;
create function public.restart_owner_inquiry_push_control(p_action text,p_endpoint text default null)
returns jsonb language sql security invoker set search_path='' as $$
 select restart_private.owner_inquiry_push_control(p_action,p_endpoint)
$$;
revoke all on function public.restart_owner_inquiry_push_control(text,text) from public,anon,authenticated;
grant execute on function public.restart_owner_inquiry_push_control(text,text) to authenticated;

select cron.schedule('restart-owner-inquiry-push','* * * * *',
 'select restart_private.reconcile_owner_inquiry_push()');
