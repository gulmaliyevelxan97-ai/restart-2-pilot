begin;
create table public.restart_retreat_private_notes (
 cohort_id uuid not null references public.restart_retreat_cohorts(id) on delete cascade,
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 kind text not null check(kind in ('journal','letter','intention','reflection')),
 content text not null check(char_length(content) between 1 and 12000),
 revision int not null default 1 check(revision>0),
 updated_at timestamptz not null default now(),
 primary key(cohort_id,user_id,kind)
);
alter table public.restart_retreat_private_notes enable row level security;
revoke all on public.restart_retreat_private_notes from public,anon,authenticated;
grant select on public.restart_retreat_private_notes to authenticated;
grant insert(cohort_id,kind,content),update(content),delete on public.restart_retreat_private_notes to authenticated;
create policy retreat_notes_own on public.restart_retreat_private_notes for all to authenticated
 using ((select auth.uid())=user_id and coalesce(auth.jwt()->>'is_anonymous','false')<>'true')
 with check ((select auth.uid())=user_id and coalesce(auth.jwt()->>'is_anonymous','false')<>'true' and exists(
  select 1 from public.restart_retreat_members m where m.cohort_id=restart_retreat_private_notes.cohort_id
    and m.user_id=(select auth.uid()) and m.role='participant'
 ));
create function restart_private.bump_retreat_note()
returns trigger language plpgsql set search_path='' as $$
begin
 new.revision:=old.revision+1;
 new.updated_at:=now();
 return new;
end
$$;
revoke all on function restart_private.bump_retreat_note() from public,anon,authenticated;
create trigger retreat_note_revision before update on public.restart_retreat_private_notes
for each row execute function restart_private.bump_retreat_note();
commit;
