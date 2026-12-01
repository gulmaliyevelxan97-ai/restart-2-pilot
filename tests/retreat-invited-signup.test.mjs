import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

test('December signup accepts only a matching, unexpired invitation or an existing pilot exception',async()=>{
 const db=new PGlite();
 try {
  await db.exec(`create role anon; create role authenticated; create role supabase_auth_admin; create schema restart_private;
   grant usage on schema restart_private to supabase_auth_admin;
   create table restart_private.pilot_emails(email text); grant select on restart_private.pilot_emails to supabase_auth_admin;
   create table public.restart_retreat_calendar(cohort_id int,published boolean,ends_at timestamptz);
   create table restart_private.retreat_invitations(cohort_id int,recipient_email text,expires_at timestamptz,redeemed_by uuid,token_hash bytea);
   insert into public.restart_retreat_calendar values(1,true,now()+interval '2 days'),(2,false,now()+interval '2 days');
   insert into restart_private.retreat_invitations values
    (1,'invited@example.test',now()+interval '1 day',null,decode(repeat('a',64),'hex')),
    (1,'expired@example.test',now()-interval '1 day',null,decode(repeat('b',64),'hex')),
    (2,'draft@example.test',now()+interval '1 day',null,decode(repeat('c',64),'hex'));
   insert into restart_private.pilot_emails values('approved@example.test');`);
  await db.exec(await readFile(new URL('../supabase/migrations/20261201000400_retreat_invited_signup.sql',import.meta.url),'utf8'));
  await db.exec('set role supabase_auth_admin');
  const outcome=async(email,provider,hash)=> (await db.query('select restart_before_user_created($1) as result',[{user:{email,
   app_metadata:{provider},user_metadata:{retreat_invite_hash:hash,full_name:'QA User',registration_data_consent_version:1}}}])).rows[0].result;
  assert.deepEqual(await outcome('invited@example.test','email','a'.repeat(64)),{});
  assert.deepEqual(await outcome('invited@example.test','google'),{});
  assert.deepEqual(await outcome('approved@example.test','email'),{});
  for(const result of [
   await outcome('invited@example.test','email'),
   await outcome('outsider@example.test','email','a'.repeat(64)),
   await outcome('outsider@example.test','google'),
   await outcome('expired@example.test','google'),
   await outcome('draft@example.test','google')
  ]) assert.equal(result.error.http_code,403);
 } finally {await db.close();}
});
