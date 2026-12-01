begin;

-- Enforce the configured signup policy when the hosted Auth Hook is disabled.
-- Existing identities, sign-ins, email confirmations and password resets only
-- update their own records, so they do not enter this INSERT guard.
create function restart_private.guard_retreat_auth_insert()
returns trigger
language plpgsql security definer set search_path='' as $$
declare
 decision jsonb;
begin
 decision:=public.restart_before_user_created(jsonb_build_object('user',jsonb_build_object(
  'email',new.email,'app_metadata',new.raw_app_meta_data,'user_metadata',new.raw_user_meta_data
 )));
 if decision ? 'error' then
  raise exception using errcode='42501',message='Signup requires a valid RESTART invitation.';
 end if;
 return new;
end
$$;
revoke all on function restart_private.guard_retreat_auth_insert() from public,anon,authenticated;
create trigger restart_retreat_auth_signup_guard before insert on auth.users
for each row execute function restart_private.guard_retreat_auth_insert();

commit;
