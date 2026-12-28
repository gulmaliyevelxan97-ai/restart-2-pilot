-- RESTART RETREAT: public inquiry by personal telephone/WhatsApp, without changing account authentication.
-- Legacy email inquiries and receipt hashes are retained; the legacy RPC remains available for old cached clients.
alter table public.restart_retreat_inquiries add column phone text;
alter table public.restart_retreat_inquiries alter column email drop not null;
alter table public.restart_retreat_inquiries add constraint restart_inquiries_one_contact
 check (num_nonnulls(email,phone)=1 and (phone is null or (phone ~ '^\+[1-9][0-9]{7,14}$' and (phone not like '+994%' or phone ~ '^\+994[0-9]{9}$'))));
grant select(phone) on public.restart_retreat_inquiries to authenticated;
create index restart_inquiries_phone_idx on public.restart_retreat_inquiries(phone,created_at desc) where phone is not null;

create function restart_inquiry_private.submit_phone_inquiry(p_event uuid,p_name text,p_phone text,p_receipt text,p_consent boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare normalized_name text:=regexp_replace(btrim(p_name),'[[:space:]]+',' ','g');
 receipt_hash_value text; existing public.restart_retreat_inquiries%rowtype;
begin
 if p_consent is distinct from true or p_name is null or p_name ~ '[[:cntrl:]]'
 or char_length(normalized_name) not between 3 and 100 or normalized_name not like '% %'
 or p_phone is null or p_phone !~ '^\+[1-9][0-9]{7,14}$'
 or (p_phone like '+994%' and p_phone !~ '^\+994[0-9]{9}$')
 or p_receipt is null or p_receipt !~ '^[a-f0-9]{64}$' then raise exception 'invalid inquiry' using errcode='22023'; end if;
 receipt_hash_value:=encode(sha256(convert_to(p_receipt,'UTF8')),'hex');
 perform pg_advisory_xact_lock(hashtextextended(receipt_hash_value,0));
 select * into existing from public.restart_retreat_inquiries where receipt_hash=receipt_hash_value;
 if found then
  if existing.event_id is not distinct from p_event and existing.phone=p_phone and existing.full_name=normalized_name then return true; end if;
  raise exception 'receipt does not match request' using errcode='22023';
 end if;
 if p_event is not null and not exists(
  select 1 from public.restart_retreat_calendar_public() e where e.id=p_event and e.registration_open and not e.preliminary and now()<e.starts_at
 ) and not exists(
  select 1 from public.restart_retreat_announcements a where a.event_id=p_event and a.published and a.interest_open
    and a.event_date >= (now() at time zone 'Asia/Baku')::date
    and not exists(select 1 from public.restart_retreat_calendar c where c.cohort_id=a.event_id and c.published)
 ) then raise exception 'registration unavailable' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_phone,1));
 if (select count(*) from public.restart_retreat_inquiries where phone=p_phone and created_at>now()-interval '1 hour')>=3
 then raise exception 'try again later' using errcode='22023'; end if;
 insert into public.restart_retreat_inquiries(event_id,full_name,phone,receipt_hash) values(p_event,normalized_name,p_phone,receipt_hash_value);
 return true;
end $$;
revoke all on function restart_inquiry_private.submit_phone_inquiry(uuid,text,text,text,boolean) from public,anon,authenticated;
grant execute on function restart_inquiry_private.submit_phone_inquiry(uuid,text,text,text,boolean) to anon,authenticated;
create function public.restart_submit_guest_phone_inquiry(p_event uuid,p_name text,p_phone text,p_receipt text,p_consent boolean)
returns boolean language sql security invoker set search_path='' as $$
 select restart_inquiry_private.submit_phone_inquiry(p_event,p_name,p_phone,p_receipt,p_consent)
$$;
revoke all on function public.restart_submit_guest_phone_inquiry(uuid,text,text,text,boolean) from public,anon,authenticated;
grant execute on function public.restart_submit_guest_phone_inquiry(uuid,text,text,text,boolean) to anon,authenticated;

-- Phone + normalized name identifies a repeat inquiry without collapsing different people
-- sharing a number. Do not assume an unverified phone is the same person as an email account.
create function restart_inquiry_private.inquiry_seat_key(p_email text,p_phone text,p_name text)
returns text language sql immutable security invoker set search_path='' as $$
 select case when p_phone is not null then 'phone:'||p_phone||':'||lower(regexp_replace(btrim(p_name),'[[:space:]]+',' ','g'))
 else 'email:'||lower(btrim(p_email)) end
$$;
revoke all on function restart_inquiry_private.inquiry_seat_key(text,text,text) from public,anon,authenticated;
create or replace function restart_inquiry_private.occupied_seats(p_event uuid)
returns bigint language sql stable security definer set search_path='' as $$
 select count(*) from (
  select restart_inquiry_private.inquiry_seat_key(i.email,i.phone,i.full_name) as seat from public.restart_retreat_inquiries i
   where i.event_id=p_event and i.status in ('confirmed','paid','completed')
  union
  select case when u.email_confirmed_at is not null and nullif(btrim(u.email),'') is not null
   then 'email:'||lower(btrim(u.email)) else 'user:'||m.user_id::text end
  from public.restart_retreat_members m join auth.users u on u.id=m.user_id
   where m.cohort_id=p_event and m.role='participant'
 ) as seats
$$;
create or replace function restart_inquiry_private.owner_roster_summary(p_event uuid)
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
 'paid',(select count(distinct restart_inquiry_private.inquiry_seat_key(email,phone,full_name)) from public.restart_retreat_inquiries where event_id=p_event and status='paid'));
end $$;
