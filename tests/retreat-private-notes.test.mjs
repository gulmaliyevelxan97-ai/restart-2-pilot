import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
test('retreat notes remain private even from the mentor and are isolated by retreat',async()=>{
 const db=new PGlite();
 const owner='10000000-0000-4000-8000-000000000000',participant='20000000-0000-4000-8000-000000000000';
 const invited='70000000-0000-4000-8000-000000000000',other='80000000-0000-4000-8000-000000000000';
 const user=async id=>db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
 try {
  await db.exec(`create role anon;create role authenticated;create schema auth;create schema restart_private;
   create function auth.uid() returns uuid language sql as $$ select current_setting('request.jwt.claim.sub',true)::uuid $$;
   create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$;
   grant usage on schema auth to authenticated;
   create table auth.users(id uuid primary key);
   create table restart_retreat_cohorts(id uuid primary key);
   create table restart_retreat_members(user_id uuid,cohort_id uuid,role text);
   grant select on restart_retreat_members to authenticated;`);
  await db.query('insert into auth.users values($1),($2)',[owner,participant]);
  await db.query('insert into restart_retreat_cohorts values($1),($2)',[invited,other]);
  await db.query("insert into restart_retreat_members values($1,$3,'mentor'),($2,$3,'participant')",[owner,participant,invited]);
  await db.exec(await readFile(new URL('../supabase/migrations/20261201000600_retreat_private_notes.sql',import.meta.url),'utf8'));
  await db.exec('set role authenticated');
  await user(participant);
  const insert=cohort=>db.query("insert into restart_retreat_private_notes(cohort_id,kind,content) values($1,'letter','synthetic note')",[cohort]);
  await insert(invited);
  await assert.rejects(insert(other),{code:'42501'});
  const row=(await db.query("update restart_retreat_private_notes set content='updated' where revision=1 returning revision")).rows[0];
  assert.equal(row.revision,2);
  assert.equal((await db.query("update restart_retreat_private_notes set content='stale' where revision=1 returning revision")).rows.length,0);
  await user(owner);
  assert.deepEqual((await db.query('select content from restart_retreat_private_notes')).rows,[]);
  await assert.rejects(insert(invited),{code:'42501'});
 }finally{await db.close();}
});
