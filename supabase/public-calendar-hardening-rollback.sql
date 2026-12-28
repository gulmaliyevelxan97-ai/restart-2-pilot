-- Restore the exact original public RPC implementations; leave helper harmlessly in place.
create or replace function public.restart_retreat_calendar_public()
returns table(id uuid,title text,arrives_at timestamptz,starts_at timestamptz,ends_at timestamptz,preliminary boolean,registration_open boolean)
language sql stable security definer set search_path='' as $$
 select c.id,c.title,d.arrives_at,d.starts_at,d.ends_at,d.preliminary,
 c.admission_open and now()<d.starts_at
 from public.restart_retreat_calendar d join public.restart_retreat_cohorts c on c.id=d.cohort_id
 where d.published order by d.starts_at desc
$$;
create or replace function public.restart_public_retreat_intake()
returns uuid language sql stable security definer set search_path='' as $$
 select case when count(*)=1 then (array_agg(id))[1] end
 from public.restart_retreat_calendar_public() where registration_open
$$;
