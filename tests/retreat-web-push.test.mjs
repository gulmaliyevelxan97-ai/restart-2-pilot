import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

test('Web Push scopes targets, honors opt-out, claims once and labels transport acceptance accurately', async()=>{
 const db=new PGlite();
 const owner='10000000-0000-4000-8000-000000000000', member='20000000-0000-4000-8000-000000000000';
 const stranger='30000000-0000-4000-8000-000000000000', event='70000000-0000-4000-8000-000000000000';
 const endpoint='https://fcm.googleapis.com/fcm/send/example';
 const subscribe=(url=endpoint,enabled=true)=> db.query('select restart_push_device($1,$2,$3,$4,$5,$6)',[url,'a'.repeat(87),'b'.repeat(22),'az',['message'],enabled]);
 const change=async(id)=>{await db.exec('reset role; set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);};
 const enqueue=(nonce,audience,confirmed,due=null)=>db.query("select restart_push_queue($1,$2,$3,null,'message','Test','Content','messages',$4,$5) as id",
  [nonce,audience,event,due,confirmed]);
 try {
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema restart_private; create schema auth; create schema vault;
   create function auth.uid() returns uuid language sql as $$ select current_setting('request.jwt.claim.sub',true)::uuid $$;
   create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$;
   create table auth.users(id uuid primary key);
   create table public.restart_school_roles(user_id uuid,role text);
   create table public.restart_retreat_cohorts(id uuid primary key);
   create table public.restart_retreat_members(user_id uuid,cohort_id uuid,role text);
   create table vault.decrypted_secrets(id uuid,decrypted_secret text);
   create function vault.create_secret(secret text,name text) returns uuid language sql as $$
     insert into vault.decrypted_secrets values(gen_random_uuid(),secret) returning id $$;`);
  await db.query('insert into auth.users values($1),($2),($3)',[owner,member,stranger]);
  await db.query('insert into restart_retreat_cohorts values($1)',[event]);
  await db.query("insert into restart_school_roles values($1,'owner')",[owner]);
  await db.query("insert into restart_retreat_members values($1,$2,'participant')",[member,event]);
  await db.exec(await readFile(new URL('../supabase/pilot/20261201_retreat_web_push.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../supabase/pilot/20261201_retreat_push_scoped_dispatch.sql',import.meta.url),'utf8'));
  await change(stranger);
  await assert.rejects(subscribe(),{code:'42501'});
  assert.equal((await db.query('select * from restart_push_inbox()')).rows.length,0);
  await change(member);
  await assert.rejects(subscribe('https://fcm.googleapis.com.attacker.test/example'),{code:'22023'});
  await subscribe();
  await assert.rejects(db.query("select * from restart_push_preview('all',null,null,'message')"),{code:'42501'});
  await assert.rejects(db.query('select * from restart_push_keys_internal()'),{code:'42501'});
  await change(owner);
  assert.equal(Number((await db.query("select recipients from restart_push_preview('cohort',$1,null,'message')",[event])).rows[0].recipients),1);
  const one='90000000-0000-4000-8000-000000000001';
  await assert.rejects(enqueue(one,'cohort',null),{code:'22023'});
  const id=(await enqueue(one,'cohort',1)).rows[0].id;
  assert.equal((await enqueue(one,'cohort',1)).rows[0].id,id);
  const tomorrow=new Date(Date.now()+86400000).toISOString();
  const future=(await enqueue('90000000-0000-4000-8000-000000000002','cohort',1,tomorrow)).rows[0].id;
  await db.query('select restart_push_cancel($1)',[future]);
  await db.exec('reset role; set role service_role');
  assert.deepEqual((await db.query('select * from restart_push_claim_scoped(null,null,true)')).rows,[]);
  assert.deepEqual((await db.query('select * from restart_push_claim_scoped($1,$2,false)',[id,stranger])).rows,[]);
  const claim=()=>db.query('select * from restart_push_claim_scoped($1,$2,false)',[id,owner]);
  const delivery=(await claim()).rows[0];
  assert.equal(delivery.job_id,id);
  assert.deepEqual((await claim()).rows,[]);
  await db.query("select restart_push_finish($1,$2,$3,'accepted')",[id,delivery.device_id,delivery.attempt]);
  await change(member);
  assert.equal((await db.query('select * from restart_push_inbox($1)',[id])).rows[0].opened,true);
  await subscribe(endpoint,false);
  await change(owner);
  const history=(await db.query('select * from restart_push_history()')).rows;
  assert.equal(Number(history.find(row=>row.id===id).accepted),1);
  assert.equal((await db.query("select devices from restart_push_preview('cohort',$1,null,'message')",[event])).rows[0].devices,0);
 } finally {await db.close();}
});
