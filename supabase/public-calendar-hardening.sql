-- Preserve the existing public API and exact published fields. Privilege boundary
-- resides in the non-exposed helper schema rather than a SECURITY DEFINER public RPC.
create function restart_inquiry_private.read_public_calendar()
returns table(id uuid,title text,arrives_at timestamptz,starts_at timestamptz,ends_at timestamptz,preliminary boolean,registration_open boolean)
language sql stable security definer set search_path='' as $$
 select c.id,c.title,d.arrives_at,d.starts_at,d.ends_at,d.preliminary,
 c.admission_open and now()<d.starts_at
 from public.restart_retreat_calendar d join public.restart_retreat_cohorts c on c.id=d.cohort_id
 where d.published order by d.starts_at desc
$$;
revoke all on function restart_inquiry_private.read_public_calendar() from public;
grant execute on function restart_inquiry_private.read_public_calendar() to anon,authenticated,service_role;
grant usage on schema restart_inquiry_private to service_role;
create or replace function public.restart_retreat_calendar_public()
returns table(id uuid,title text,arrives_at timestamptz,starts_at timestamptz,ends_at timestamptz,preliminary boolean,registration_open boolean)
language sql stable security invoker set search_path='' as $$
 select * from restart_inquiry_private.read_public_calendar()
$$;
create or replace function public.restart_public_retreat_intake()
returns uuid language sql stable security invoker set search_path='' as $$
 select case when count(*)=1 then (array_agg(id))[1] end
 from public.restart_retreat_calendar_public() where registration_open
$$;
