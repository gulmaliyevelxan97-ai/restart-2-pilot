-- Additive RESTART 3.0 inquiry workflow. Existing memberships and users are untouched.
-- Private helpers are isolated from the public Data API; public wrappers are invokers.
create schema if not exists restart_inquiry_private;
revoke all on schema restart_inquiry_private from public;
grant usage on schema restart_inquiry_private to anon, authenticated;
create table if not exists public.restart_retreat_inquiries (
 id uuid primary key default gen_random_uuid(),
 event_id uuid references public.restart_retreat_cohorts(id),
 full_name text not null check (char_length(full_name) between 1 and 100),
 email text not null check (char_length(email) between 3 and 254),
 receipt_hash text not null unique check(receipt_hash ~ '^[a-f0-9]{64}$'),
 status text not null default 'pending' check(status in ('pending','confirmed','waitlist','paid','cancelled','completed','declined')),
 created_at timestamptz not null default now(),
 consent_at timestamptz not null default now()
);
alter table public.restart_retreat_inquiries enable row level security;
revoke all on public.restart_retreat_inquiries from public, anon, authenticated;
grant select (id,event_id,full_name,email,status,created_at,consent_at) on public.restart_retreat_inquiries to authenticated;
grant update(status) on public.restart_retreat_inquiries to authenticated;
create policy inquiry_owner_read on public.restart_retreat_inquiries for select to authenticated
 using ((select restart_private.school_is_owner()) and (select coalesce(auth.jwt()->>'is_anonymous','false'))<>'true');
create policy inquiry_owner_status on public.restart_retreat_inquiries for update to authenticated
 using ((select restart_private.school_is_owner()) and (select coalesce(auth.jwt()->>'is_anonymous','false'))<>'true')
 with check ((select restart_private.school_is_owner()) and (select coalesce(auth.jwt()->>'is_anonymous','false'))<>'true');
create index if not exists restart_inquiries_created_idx on public.restart_retreat_inquiries(created_at desc);
create index if not exists restart_inquiries_event_idx on public.restart_retreat_inquiries(event_id,status);
create index if not exists restart_inquiries_contact_idx on public.restart_retreat_inquiries(email,created_at desc);

create function restart_inquiry_private.submit_inquiry(p_event uuid,p_name text,p_email text,p_receipt text,p_consent boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare
 normalized_email text:=lower(btrim(p_email));
 receipt_hash_value text;
begin
 if p_consent is distinct from true or p_name is null or char_length(btrim(p_name)) not between 1 and 100
    or p_name ~ '[[:cntrl:]]' or normalized_email is null or char_length(normalized_email)>254
    or normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or p_receipt is null or p_receipt !~ '^[a-f0-9]{64}$' then
   raise exception 'invalid inquiry' using errcode='22023';
 end if;
 receipt_hash_value:=encode(sha256(convert_to(p_receipt,'UTF8')),'hex');
 -- Serialization for duplicate retries and modest per-contact throttling.
 perform pg_advisory_xact_lock(hashtextextended(receipt_hash_value, 0));
 if exists(select 1 from public.restart_retreat_inquiries where receipt_hash=receipt_hash_value) then return true; end if;
 if p_event is not null and not exists (
  select 1 from public.restart_retreat_calendar_public() e where e.id=p_event and e.registration_open and not e.preliminary and now()<e.starts_at
 ) then raise exception 'registration unavailable' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(normalized_email,1));
 if (select count(*) from public.restart_retreat_inquiries where email=normalized_email and created_at>now()-interval '1 hour')>=3
 then raise exception 'try again later' using errcode='22023'; end if;
 insert into public.restart_retreat_inquiries(event_id,full_name,email,receipt_hash)
 values(p_event,btrim(p_name),normalized_email,receipt_hash_value);
 return true;
end $$;

create function restart_inquiry_private.inquiry_access(p_receipt text,p_cancel boolean)
returns text language plpgsql security definer set search_path='' as $$
declare h text; s text;
begin
 if p_receipt is null or p_receipt !~ '^[a-f0-9]{64}$' then return null; end if;
 h:=encode(sha256(convert_to(p_receipt,'UTF8')),'hex');
 if p_cancel is true then
  update public.restart_retreat_inquiries set status='cancelled'
  where receipt_hash=h and status in ('pending','waitlist','confirmed');
 end if;
 select status into s from public.restart_retreat_inquiries where receipt_hash=h;
 return s;
end $$;

revoke all on function restart_inquiry_private.submit_inquiry(uuid,text,text,text,boolean) from public;
revoke all on function restart_inquiry_private.inquiry_access(text,boolean) from public;
grant execute on function restart_inquiry_private.submit_inquiry(uuid,text,text,text,boolean) to anon,authenticated;
grant execute on function restart_inquiry_private.inquiry_access(text,boolean) to anon,authenticated;
create function public.restart_submit_guest_inquiry(p_event uuid,p_name text,p_email text,p_receipt text,p_consent boolean)
returns boolean language sql security invoker set search_path='' as $$
 select restart_inquiry_private.submit_inquiry(p_event,p_name,p_email,p_receipt,p_consent)
$$;
create function public.restart_guest_inquiry_access(p_receipt text,p_cancel boolean default false)
returns text language sql security invoker set search_path='' as $$
 select restart_inquiry_private.inquiry_access(p_receipt,p_cancel)
$$;
revoke all on function public.restart_submit_guest_inquiry(uuid,text,text,text,boolean) from public;
revoke all on function public.restart_guest_inquiry_access(text,boolean) from public;
grant execute on function public.restart_submit_guest_inquiry(uuid,text,text,text,boolean) to anon,authenticated;
grant execute on function public.restart_guest_inquiry_access(text,boolean) to anon,authenticated;

-- Optional owner-managed offer details. Nothing is invented or published by default.
create table public.restart_retreat_offers (
 event_id uuid primary key references public.restart_retreat_cohorts(id),
 price_azn numeric(9,2) check (price_azn>=0),
 capacity integer check(capacity between 1 and 10000),
 whatsapp_url text check(whatsapp_url is null or whatsapp_url ~ '^https://wa[.]me/[1-9][0-9]{7,14}$')
);
alter table public.restart_retreat_offers enable row level security;
revoke all on public.restart_retreat_offers from public, anon, authenticated;
grant select on public.restart_retreat_offers to anon,authenticated;
grant insert(event_id,price_azn,capacity,whatsapp_url),update(price_azn,capacity,whatsapp_url) on public.restart_retreat_offers to authenticated;
create policy offer_public_read on public.restart_retreat_offers for select to anon,authenticated
 using (exists(select 1 from public.restart_retreat_calendar_public() e where e.id=event_id));
create policy offer_owner_read on public.restart_retreat_offers for select to authenticated
 using ((select restart_private.school_is_owner()));
create policy offer_owner_insert on public.restart_retreat_offers for insert to authenticated
 with check ((select restart_private.school_is_owner()));
create policy offer_owner_update on public.restart_retreat_offers for update to authenticated
 using ((select restart_private.school_is_owner())) with check ((select restart_private.school_is_owner()));

create function restart_inquiry_private.enforce_guest_capacity()
returns trigger language plpgsql security definer set search_path='' as $$
declare cap integer; booked integer;
begin
 if new.event_id is null or new.status not in ('confirmed','paid','completed') or old.status in ('confirmed','paid','completed') then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.event_id::text,2));
 select capacity into cap from public.restart_retreat_offers where event_id=new.event_id;
 if cap is null then return new; end if;
 select count(*) into booked from public.restart_retreat_inquiries
 where event_id=new.event_id and status in ('confirmed','paid','completed') and id<>new.id;
 -- Existing participant accounts may overlap explicitly with confirmed inquiries.
 -- Guest capacity is tracked only for this workflow, so do not claim global remaining seats.
 if booked>=cap then raise exception 'guest capacity reached' using errcode='23514'; end if;
 return new;
end $$;
revoke all on function restart_inquiry_private.enforce_guest_capacity() from public,anon,authenticated;
create trigger restart_inquiry_capacity before update of status on public.restart_retreat_inquiries
 for each row execute function restart_inquiry_private.enforce_guest_capacity();
