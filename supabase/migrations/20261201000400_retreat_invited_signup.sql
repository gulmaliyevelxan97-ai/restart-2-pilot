begin;

-- Only Supabase Auth can query this invitation predicate; it never returns an
-- invitation's identity or address to a public client.
create function restart_private.retreat_signup_invited(p_email text, p_hash text)
returns boolean
language sql stable security definer set search_path='' as $$
 select exists (
  select 1 from restart_private.retreat_invitations i
  join public.restart_retreat_calendar c on c.cohort_id=i.cohort_id
  where i.recipient_email=lower(btrim(p_email))
    and i.redeemed_by is null and i.expires_at>now()
    and c.published and c.ends_at>now()
    and (p_hash is null or encode(i.token_hash,'hex')=p_hash)
 )
$$;
revoke all on function restart_private.retreat_signup_invited(text,text) from public,anon,authenticated;
grant execute on function restart_private.retreat_signup_invited(text,text) to supabase_auth_admin;

create or replace function public.restart_before_user_created(event jsonb)
returns jsonb
language plpgsql
set search_path='' as $$
declare
 account_email text := lower(btrim(event #>> '{user,email}'));
 provider text := event #>> '{user,app_metadata,provider}';
 invite_hash text := event #>> '{user,user_metadata,retreat_invite_hash}';
 contact_name text := btrim(event #>> '{user,user_metadata,full_name}');
begin
 if exists(select 1 from restart_private.pilot_emails p where p.email=account_email) then
  return '{}'::jsonb;
 end if;
 if account_email is not null and (
  (provider='google' and restart_private.retreat_signup_invited(account_email,null))
  or (provider='email' and invite_hash ~ '^[a-f0-9]{64}$'
    and event #>> '{user,user_metadata,registration_data_consent_version}'='1'
    and char_length(contact_name) between 1 and 160 and contact_name !~ '[[:cntrl:]]'
    and restart_private.retreat_signup_invited(account_email,invite_hash))
 ) then
  return '{}'::jsonb;
 end if;
 return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','Signup requires a valid RESTART invitation.'));
end
$$;

commit;
