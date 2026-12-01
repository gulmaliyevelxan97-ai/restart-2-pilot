begin;
create table restart_private.push_config (
 id boolean primary key default true check(id),
 public_key text not null,
 vault_id uuid not null
);
create table restart_private.push_devices (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users on delete cascade,
 endpoint text not null unique,
 p256dh text not null,
 client_auth text not null,
 lang text not null check(lang in ('ru','az','en')),
 categories text[] not null,
 enabled boolean not null default true,
 updated_at timestamptz not null default now()
);
create table restart_private.push_jobs (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users on delete cascade,
 nonce uuid not null,
 audience text not null,
 cohort_id uuid references public.restart_retreat_cohorts,
 category text not null,
 title text not null,
 body text not null,
 target text not null,
 due_at timestamptz not null,
 cancelled boolean not null default false,
 created_at timestamptz not null default now(),
 unique(owner_id,nonce)
);
create table restart_private.push_deliveries (
 job_id uuid references restart_private.push_jobs on delete cascade,
 device_id uuid references restart_private.push_devices on delete cascade,
 recipient_id uuid not null references auth.users on delete cascade,
 status text not null default 'queued' check(status in ('queued','sending','accepted','failed','expired','cancelled')),
 attempt integer not null default 0,
 next_attempt timestamptz not null default now(),
 opened_at timestamptz,
 primary key(job_id,device_id)
);
create index push_due_delivery on restart_private.push_deliveries(next_attempt) where status in ('queued','sending');
create index push_recipient_delivery on restart_private.push_deliveries(recipient_id,job_id);
alter table restart_private.push_config enable row level security;
alter table restart_private.push_devices enable row level security;
alter table restart_private.push_jobs enable row level security;
alter table restart_private.push_deliveries enable row level security;
revoke all on restart_private.push_config,restart_private.push_devices,restart_private.push_jobs,restart_private.push_deliveries from public,anon,authenticated;

create function public.restart_push_owner()
returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(auth.jwt()->>'is_anonymous','false')<>'true' and exists(
  select 1 from public.restart_school_roles where user_id=(select auth.uid()) and role='owner'
 )
$$;

create function public.restart_push_key()
returns text language sql stable security definer set search_path='' as $$
 select public_key from restart_private.push_config
$$;

create function public.restart_push_setup(p_public text,p_private text)
returns text language plpgsql security definer set search_path='' as $$
declare existing text;
begin
 perform pg_catalog.pg_advisory_xact_lock(18371,20261202);
 select public_key into existing from restart_private.push_config;
 if found then return existing; end if;
 if p_public !~ '^[A-Za-z0-9_-]{87}$' or p_private !~ '^[A-Za-z0-9_-]{43}$' then
  raise exception 'Invalid VAPID configuration';
 end if;
 insert into restart_private.push_config(public_key,vault_id)
 values(p_public,vault.create_secret(p_private,'restart_retreat_vapid_private'));
 return p_public;
end $$;

create function public.restart_push_keys_internal()
returns table(public_key text,private_key text) language sql stable security definer set search_path='' as $$
 select c.public_key,s.decrypted_secret from restart_private.push_config c
 join vault.decrypted_secrets s on s.id=c.vault_id
$$;

create function public.restart_push_device(p_endpoint text,p_key text,p_auth text,p_lang text,p_categories text[],p_enabled boolean)
returns void language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid();
begin
 if actor is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' then
  raise exception 'Account required' using errcode='42501';
 end if;
 if not p_enabled then
  update restart_private.push_devices set enabled=false,updated_at=now() where user_id=actor and endpoint=p_endpoint;
  return;
 end if;
 if not (public.restart_push_owner() or exists (
  select 1 from public.restart_retreat_members where user_id=actor and role='participant'
 )) then raise exception 'Retreat access required' using errcode='42501'; end if;
 if p_endpoint is null or length(p_endpoint)>1600 or
  p_endpoint !~ '^https://(fcm[.]googleapis[.]com|updates[.]push[.]services[.]mozilla[.]com|push[.]services[.]mozilla[.]com|([a-z0-9-]+[.])*push[.]apple[.]com)/[A-Za-z0-9_./?&=%:+~-]+$'
  or p_key is null or p_key !~ '^[A-Za-z0-9_-]{87}$' or p_auth is null or p_auth !~ '^[A-Za-z0-9_-]{22}$'
  or p_lang not in ('ru','az','en') or p_categories is null or cardinality(p_categories) not between 1 and 5
  or array_position(p_categories,null) is not null
  or not p_categories <@ array['message','programme','practice','task','retreat'] then
  raise exception 'Invalid push subscription' using errcode='22023';
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(actor::text),20261203);
 if exists(select 1 from restart_private.push_devices where endpoint=p_endpoint and user_id<>actor) then
  raise exception 'Recreate the browser subscription for this account' using errcode='42501';
 end if;
 if (select count(*) from restart_private.push_devices where user_id=actor and enabled and endpoint<>p_endpoint)>=8 then
  raise exception 'Device limit reached' using errcode='22023';
 end if;
 insert into restart_private.push_devices(user_id,endpoint,p256dh,client_auth,lang,categories)
 values(actor,p_endpoint,p_key,p_auth,p_lang,p_categories)
 on conflict(endpoint) do update set enabled=true,p256dh=excluded.p256dh,client_auth=excluded.client_auth,
 lang=excluded.lang,categories=excluded.categories,updated_at=now()
 where restart_private.push_devices.user_id=actor;
end $$;

create function restart_private.push_targets(actor uuid,p_audience text,p_cohort uuid,p_users uuid[],p_category text)
returns table(device_id uuid,user_id uuid) language sql stable set search_path='' as $$
 select d.id,d.user_id from restart_private.push_devices d
 where d.enabled and p_category=any(d.categories) and
  case p_audience when 'self' then d.user_id=actor
  else exists(
   select 1 from public.restart_retreat_members m where m.user_id=d.user_id and m.role='participant'
   and case p_audience when 'all' then true when 'cohort' then m.cohort_id=p_cohort
     when 'selected' then d.user_id=any(p_users) else false end
  ) end
$$;
create function public.restart_push_preview(p_audience text,p_cohort uuid,p_users uuid[],p_category text)
returns table(recipients bigint,devices bigint) language plpgsql stable security definer set search_path='' as $$
begin
 if not public.restart_push_owner() then raise exception 'Founder required' using errcode='42501'; end if;
 return query select count(distinct t.user_id),count(*) from restart_private.push_targets(auth.uid(),p_audience,p_cohort,p_users,p_category) t;
end $$;

create function public.restart_push_queue(p_nonce uuid,p_audience text,p_cohort uuid,p_users uuid[],p_category text,p_title text,p_body text,p_target text,p_due timestamptz,p_confirmed integer)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 result uuid;
 chosen jsonb;
 recipients int;
 due timestamptz:=coalesce(p_due,now());
begin
 if not public.restart_push_owner() then raise exception 'Founder required' using errcode='42501'; end if;
 if p_nonce is null or p_audience is null or p_audience not in ('self','all','cohort','selected')
  or coalesce(cardinality(p_users),0)>250 or p_category is null
  or p_category not in ('message','programme','practice','task','retreat')
  or p_target is null or p_target not in ('messages','programme','tasks','practice','retreat')
  or coalesce(char_length(btrim(p_title)),0) not between 1 and 80
  or coalesce(char_length(btrim(p_body)),0) not between 1 and 1200
  or (p_due is not null and (p_due<now() or p_due>now()+interval '90 days')) then
  raise exception 'Invalid notification' using errcode='22023';
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(actor::text),20261204);
 select id into result from restart_private.push_jobs where owner_id=actor and nonce=p_nonce;
 if found then return result; end if;
 if (select count(*) from restart_private.push_jobs where owner_id=actor and created_at>now()-interval '1 hour')>=12 then
  raise exception 'Notification rate limit' using errcode='22023';
 end if;
 select jsonb_agg(to_jsonb(t)),count(distinct t.user_id) into chosen,recipients
 from restart_private.push_targets(actor,p_audience,p_cohort,p_users,p_category) t;
 if recipients=0 or (p_audience<>'self' and p_confirmed is distinct from recipients) then
  raise exception 'Recipient confirmation required' using errcode='22023';
 end if;
 insert into restart_private.push_jobs(owner_id,nonce,audience,cohort_id,category,title,body,target,due_at)
 values(actor,p_nonce,p_audience,p_cohort,p_category,btrim(p_title),btrim(p_body),p_target,due) returning id into result;
 insert into restart_private.push_deliveries(job_id,device_id,recipient_id,next_attempt)
 select result,t.device_id,t.user_id,due from jsonb_to_recordset(chosen) t(device_id uuid,user_id uuid);
 return result;
end $$;

create function public.restart_push_history()
returns table(id uuid,title text,due_at timestamptz,cancelled boolean,total bigint,accepted bigint,failed bigint,expired bigint,opened bigint)
language sql stable security definer set search_path='' as $$
 select j.id,j.title,j.due_at,j.cancelled,count(*),count(*) filter(where d.status='accepted'),
 count(*) filter(where d.status='failed'),count(*) filter(where d.status='expired'),count(distinct d.recipient_id) filter(where d.opened_at is not null)
 from restart_private.push_jobs j join restart_private.push_deliveries d on d.job_id=j.id
 where public.restart_push_owner() and j.owner_id=(select auth.uid())
 group by j.id order by j.created_at desc limit 100
$$;
create function public.restart_push_cancel(p_id uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.restart_push_owner() then raise exception 'Founder required' using errcode='42501'; end if;
 update restart_private.push_jobs set cancelled=true where id=p_id and owner_id=auth.uid() and due_at>now() and not cancelled;
 if not found then raise exception 'Only future notifications can be cancelled' using errcode='22023'; end if;
 update restart_private.push_deliveries set status='cancelled' where job_id=p_id and status='queued';
end $$;

create function public.restart_push_inbox(p_open uuid default null)
returns table(id uuid,title text,body text,target text,sent_at timestamptz,opened boolean)
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' then return; end if;
 if p_open is not null then
  update restart_private.push_deliveries d set opened_at=coalesce(d.opened_at,now())
   where job_id=p_open and recipient_id=auth.uid() and status in ('accepted','sending');
 end if;
 return query select j.id,j.title,j.body,j.target,j.due_at,bool_or(d.opened_at is not null)
 from restart_private.push_jobs j join restart_private.push_deliveries d on d.job_id=j.id
 where d.recipient_id=auth.uid() and d.status='accepted' group by j.id order by j.due_at desc limit 100;
end $$;

create function public.restart_push_claim()
returns table(job_id uuid,device_id uuid,attempt integer,endpoint text,p256dh text,client_auth text,lang text)
language plpgsql security definer set search_path='' as $$
begin
 update restart_private.push_deliveries d set status='cancelled'
 from restart_private.push_jobs j,restart_private.push_devices s
 where d.job_id=j.id and d.device_id=s.id and d.status in ('queued','sending') and (
 j.cancelled or j.due_at<now()-interval '30 minutes' or not s.enabled or not j.category=any(s.categories)
 or (j.audience='cohort' and not exists (select 1 from public.restart_retreat_members m where m.cohort_id=j.cohort_id and m.user_id=d.recipient_id and m.role='participant'))
 or (j.audience in ('all','selected') and not exists (select 1 from public.restart_retreat_members m where m.user_id=d.recipient_id and m.role='participant'))
 );
 return query
 with pick as (
  select d.job_id,d.device_id from restart_private.push_deliveries d join restart_private.push_jobs j on j.id=d.job_id
  where d.next_attempt<=now() and d.status in ('queued','sending') and d.attempt<4 and not j.cancelled
  order by d.next_attempt limit 25 for update of d skip locked
 ), claimed as (
  update restart_private.push_deliveries d set status='sending',attempt=d.attempt+1,next_attempt=now()+interval '5 minutes'
  from pick p where d.job_id=p.job_id and d.device_id=p.device_id
  returning d.job_id,d.device_id,d.attempt
 )
 select c.job_id,c.device_id,c.attempt,s.endpoint,s.p256dh,s.client_auth,s.lang from claimed c
 join restart_private.push_devices s on s.id=c.device_id;
 update restart_private.push_deliveries d set status='failed'
  where d.status='sending' and d.attempt>=4 and d.next_attempt<=now();
end $$;

create function public.restart_push_finish(p_job uuid,p_device uuid,p_attempt integer,p_outcome text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_outcome not in ('accepted','failed','expired','retry') then raise exception 'Invalid outcome'; end if;
 update restart_private.push_deliveries set
 status=case when p_outcome='retry' then case when attempt<4 then 'queued' else 'failed' end else p_outcome end,
 next_attempt=now()+make_interval(mins=>least(10,attempt*2))
 where job_id=p_job and device_id=p_device and attempt=p_attempt and status='sending';
 if found and p_outcome='expired' then
  update restart_private.push_devices set enabled=false where id=p_device;
 end if;
end $$;

revoke all on function public.restart_push_owner(),public.restart_push_key(),public.restart_push_device(text,text,text,text,text[],boolean),
 public.restart_push_preview(text,uuid,uuid[],text),public.restart_push_queue(uuid,text,uuid,uuid[],text,text,text,text,timestamptz,integer),
 public.restart_push_history(),public.restart_push_cancel(uuid),public.restart_push_inbox(uuid),public.restart_push_setup(text,text),
 public.restart_push_keys_internal(),public.restart_push_claim(),public.restart_push_finish(uuid,uuid,integer,text)
 from public,anon,authenticated;
grant execute on function public.restart_push_owner(),public.restart_push_key(),public.restart_push_device(text,text,text,text,text[],boolean),
 public.restart_push_preview(text,uuid,uuid[],text),public.restart_push_queue(uuid,text,uuid,uuid[],text,text,text,text,timestamptz,integer),
 public.restart_push_history(),public.restart_push_cancel(uuid),public.restart_push_inbox(uuid) to authenticated;
grant execute on function public.restart_push_setup(text,text),public.restart_push_keys_internal(),public.restart_push_claim(),
 public.restart_push_finish(uuid,uuid,integer,text) to service_role;
revoke all on function restart_private.push_targets(uuid,text,uuid,uuid[],text) from public,anon,authenticated;
commit;
