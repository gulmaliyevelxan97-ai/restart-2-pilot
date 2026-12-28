-- RESTART 4.0: a confirmed day can be announced without inventing timestamps.
-- No existing users, cohorts, memberships, or calendar rows are removed or rewritten.
create table public.restart_retreat_announcements (
 event_id uuid primary key references public.restart_retreat_cohorts(id),
 event_date date not null unique,
 title text not null check(char_length(title) between 1 and 160),
 published boolean not null default false,
 interest_open boolean not null default true
);
alter table public.restart_retreat_announcements enable row level security;
revoke all on public.restart_retreat_announcements from public,anon,authenticated;
grant select on public.restart_retreat_announcements to anon,authenticated;
grant insert(event_id,event_date,title,published,interest_open),update(event_date,title,published,interest_open) on public.restart_retreat_announcements to authenticated;
create policy announcement_public_read on public.restart_retreat_announcements for select to anon,authenticated using(published);
create policy announcement_owner_read on public.restart_retreat_announcements for select to authenticated using((select restart_private.school_is_owner()));
create policy announcement_owner_insert on public.restart_retreat_announcements for insert to authenticated with check((select restart_private.school_is_owner()));
create policy announcement_owner_update on public.restart_retreat_announcements for update to authenticated using((select restart_private.school_is_owner())) with check((select restart_private.school_is_owner()));

-- One verified owner; create an event identity now, not a synthetic time or an invitation.
do $$
declare v_event uuid; v_owner uuid;
begin
 if (select count(*) from public.restart_school_roles where role='owner')<>1 then raise exception 'Founder identity must be verified'; end if;
 if exists(select 1 from public.restart_retreat_calendar where (starts_at at time zone 'Asia/Baku')::date='2027-01-09') then raise exception 'January retreat already exists'; end if;
 select user_id into v_owner from public.restart_school_roles where role='owner';
 insert into public.restart_retreat_cohorts(title) values('RESTART RETREAT — 9 January 2027') returning id into v_event;
 insert into public.restart_retreat_members(cohort_id,user_id,role) values(v_event,v_owner,'mentor');
 insert into public.restart_retreat_announcements(event_id,event_date,title,published,interest_open)
 values(v_event,'2027-01-09','RESTART RETREAT',true,true);
end $$;

-- The published day allows a preliminary inquiry, but not an automatic reservation.
create or replace function restart_inquiry_private.submit_inquiry(p_event uuid,p_name text,p_email text,p_receipt text,p_consent boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare normalized_email text:=lower(btrim(p_email)); receipt_hash_value text; existing public.restart_retreat_inquiries%rowtype;
begin
 if p_consent is distinct from true or p_name is null or char_length(btrim(p_name)) not between 1 and 100
 or p_name ~ '[[:cntrl:]]' or normalized_email is null or char_length(normalized_email)>254
 or normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
 or p_receipt is null or p_receipt !~ '^[a-f0-9]{64}$' then raise exception 'invalid inquiry' using errcode='22023'; end if;
 receipt_hash_value:=encode(sha256(convert_to(p_receipt,'UTF8')),'hex');
 perform pg_advisory_xact_lock(hashtextextended(receipt_hash_value,0));
 select * into existing from public.restart_retreat_inquiries where receipt_hash=receipt_hash_value;
 if found then
  if existing.event_id is not distinct from p_event and existing.email=normalized_email and existing.full_name=btrim(p_name) then return true; end if;
  raise exception 'receipt does not match request' using errcode='22023';
 end if;
 if p_event is not null and not exists(
  select 1 from public.restart_retreat_calendar_public() e where e.id=p_event and e.registration_open and not e.preliminary and now()<e.starts_at
 ) and not exists(
  select 1 from public.restart_retreat_announcements a where a.event_id=p_event and a.published and a.interest_open
    and a.event_date >= (now() at time zone 'Asia/Baku')::date
    and not exists(select 1 from public.restart_retreat_calendar c where c.cohort_id=a.event_id and c.published)
 ) then raise exception 'registration unavailable' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(normalized_email,1));
 if (select count(*) from public.restart_retreat_inquiries where email=normalized_email and created_at>now()-interval '1 hour')>=3
 then raise exception 'try again later' using errcode='22023'; end if;
 insert into public.restart_retreat_inquiries(event_id,full_name,email,receipt_hash) values(p_event,btrim(p_name),normalized_email,receipt_hash_value);
 return true;
end $$;

-- Published day offers may be read before a timed calendar is published.
alter policy offer_public_read on public.restart_retreat_offers using(
 exists(select 1 from public.restart_retreat_calendar_public() e where e.id=event_id)
 or exists(select 1 from public.restart_retreat_announcements a where a.event_id=restart_retreat_offers.event_id and a.published)
);

-- Unified distinct occupied seats: confirmed/paid/attended guest inquiries plus
-- accepted participant memberships. Exact normalized email joins the two paths.
-- An account with no verified email gets its distinct user identity; pending invitations do not occupy a seat.
create function restart_inquiry_private.occupied_seats(p_event uuid)
returns bigint language sql stable security definer set search_path='' as $$
 select count(*) from (
  select 'email:'||lower(btrim(i.email)) as seat from public.restart_retreat_inquiries i
   where i.event_id=p_event and i.status in ('confirmed','paid','completed')
  union
  select case when u.email_confirmed_at is not null and nullif(btrim(u.email),'') is not null
   then 'email:'||lower(btrim(u.email)) else 'user:'||m.user_id::text end
  from public.restart_retreat_members m join auth.users u on u.id=m.user_id
   where m.cohort_id=p_event and m.role='participant'
 ) as seats
$$;
revoke all on function restart_inquiry_private.occupied_seats(uuid) from public,anon,authenticated;
create function restart_inquiry_private.check_retreat_capacity()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_event uuid; cap integer;
begin
 if tg_table_name='restart_retreat_members' then
  if new.role<>'participant' then return new; end if;
  v_event:=new.cohort_id;
 elsif tg_table_name='restart_retreat_inquiries' then
  if new.event_id is null or new.status not in ('confirmed','paid','completed') then return new; end if;
  v_event:=new.event_id;
 else v_event:=new.event_id;
 end if;
 perform pg_advisory_xact_lock(hashtextextended(v_event::text,2));
 select capacity into cap from public.restart_retreat_offers where event_id=v_event;
 if cap is not null and restart_inquiry_private.occupied_seats(v_event)>cap then
  raise exception 'retreat capacity reached' using errcode='23514';
 end if;
 return new;
end $$;
revoke all on function restart_inquiry_private.check_retreat_capacity() from public,anon,authenticated;
drop trigger restart_inquiry_capacity on public.restart_retreat_inquiries;
create trigger restart_v4_inquiry_capacity after insert or update of status,event_id on public.restart_retreat_inquiries
 for each row execute function restart_inquiry_private.check_retreat_capacity();
create trigger restart_v4_member_capacity after insert or update of role,cohort_id on public.restart_retreat_members
 for each row execute function restart_inquiry_private.check_retreat_capacity();
create trigger restart_v4_offer_capacity after insert or update of capacity on public.restart_retreat_offers
 for each row execute function restart_inquiry_private.check_retreat_capacity();

create function restart_inquiry_private.owner_roster_summary(p_event uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare cap integer; occupied bigint;
begin
 if auth.uid() is null or not coalesce(restart_private.school_is_owner(),false)
 or coalesce(auth.jwt()->>'is_anonymous','false')='true' then raise exception 'owner only' using errcode='42501'; end if;
 select capacity into cap from public.restart_retreat_offers where event_id=p_event;
 occupied:=restart_inquiry_private.occupied_seats(p_event);
 return jsonb_build_object('capacity',cap,'occupied',occupied,'remaining',case when cap is null then null else greatest(0,cap-occupied) end,
 'members',(select count(*) from public.restart_retreat_members where cohort_id=p_event and role='participant'),
 'pending',(select count(*) from public.restart_retreat_inquiries where event_id=p_event and status='pending'),
 'waitlist',(select count(*) from public.restart_retreat_inquiries where event_id=p_event and status='waitlist'),
 'paid',(select count(distinct lower(btrim(email))) from public.restart_retreat_inquiries where event_id=p_event and status='paid'));
end $$;
revoke all on function restart_inquiry_private.owner_roster_summary(uuid) from public,anon,authenticated;
grant execute on function restart_inquiry_private.owner_roster_summary(uuid) to authenticated;
create function public.restart_retreat_roster_summary(p_event uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select restart_inquiry_private.owner_roster_summary(p_event)
$$;
revoke all on function public.restart_retreat_roster_summary(uuid) from public,anon,authenticated;
grant execute on function public.restart_retreat_roster_summary(uuid) to authenticated;
