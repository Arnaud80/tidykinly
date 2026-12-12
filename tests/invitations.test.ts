import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
const ids = [1,2,3,4,5,6].map(i => `${i}${'0'.repeat(7)}-0000-4000-8000-000000000000`);
test('email-only invitations enforce recipient proof, owner authority, single use, isolation and limits', async () => {
 const db = new PGlite();
 try {
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth;
   create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
   create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
   grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
  for (let i=0;i<ids.length;i++) await db.query('insert into auth.users values($1,$2,$3)', [ids[i],`user${i}@example.test`,i===5?null:new Date().toISOString()]);
  for (const file of ['schema.sql','invitations.sql']) await db.exec(await readFile(new URL(`../supabase/${file}`, import.meta.url),'utf8'));
  let currentIdentity=0;
  const identity = async (i: number) => {currentIdentity=i;return db.exec(`reset role; select set_config('request.jwt.claim.sub','${ids[i] || ''}',false); set role authenticated;`);};
  const issue = async (address: string) => {
    const previous=currentIdentity;await db.exec('reset role; set role service_role');
    try { return (await db.query<{data:any}>('select public.household_invitation_issue($1,$2) data',[ids[0],address])).rows[0].data; }
    finally { await identity(previous); }
  };
  const rpc = async (action: string,payload: unknown={}) => (await db.query<{data:any}>('select public.household_invitation($1,$2::jsonb) data',[action,JSON.stringify(payload)])).rows[0].data;
  const recipient = async (token: string) => (await db.query<{data:any}>('select public.household_invitation_recipient($1) data',[token])).rows[0].data;
  const claim = async (token: string,address: string) => (await db.query<{data:any}>('select public.household_invitation_signup_claim($1,$2) data',[token,address])).rows[0].data;
  await db.exec('set role anon');
  await assert.rejects(()=>rpc('list'), /permission denied/);
  assert.equal(await recipient('wrong'),null);
  await assert.rejects(()=>claim('a'.repeat(32),'user1@example.test'),/permission denied/);
  await identity(0);
  const created = (await db.query<{data:any}>("select public.household_action('create','{\"name\":\"Home\",\"memberName\":\"Owner\"}') data")).rows[0].data;
  await assert.rejects(()=>rpc('code'),/invalid_action/);
  await assert.rejects(()=>rpc('email',{email:'user1@example.test'}),/invalid_action/);
  await assert.rejects(()=>db.query('select public.household_invitation_issue($1,$2)',[ids[0],'user1@example.test']),/permission denied/);
  await assert.rejects(()=>issue('invalid'),/invalid_email/);
  const invite = await issue(' USER1@example.test ');
  await db.exec('reset role; set role anon;');
  assert.deepEqual(await recipient(invite.token),{email:'user1@example.test',canConfirm:true});
  await assert.rejects(()=>db.query('select * from private.household_invites'),/permission denied/);
  await db.exec(`reset role; update private.household_invites set proof_eligible=false where id='${invite.id}'; set role anon`);
  assert.deepEqual(await recipient(invite.token),{email:'user1@example.test',canConfirm:false});
  await db.exec('reset role; set role service_role');
  assert.equal(await claim(invite.token,'user1@example.test'),null);
  await db.exec(`reset role; update private.household_invites set proof_eligible=true where id='${invite.id}'; set role service_role`);
  assert.equal(await claim(invite.token,'other@example.test'),null);
  for(let i=0;i<5;i++) assert.deepEqual(await claim(invite.token,'USER1@example.test'),{email:'user1@example.test'});
  assert.equal(await claim(invite.token,'user1@example.test'),null);
  await db.exec('reset role; set role service_role');
  await assert.rejects(()=>db.query('select public.household_invitation_issue($1,$2)',[ids[2],'user2@example.test']),/forbidden/);
  await identity(2);
  for(const action of ['list','code','email','revoke']) await assert.rejects(()=>rpc(action,{email:'x@example.test',id:invite.id}),/forbidden/);
  assert.equal((await rpc('join',{token:invite.token,memberName:'Wrong recipient'})).error,'invalid_invitation');
  await identity(5);
  await assert.rejects(()=>rpc('join',{token:invite.token,memberName:'Unconfirmed'}),/email_unconfirmed/);
  await identity(1);
  const joined = await rpc('join',{token:invite.token,memberName:'Member',role:'owner'});
  assert.equal(joined.householdId,created.householdId);
  assert.equal(joined.members.at(-1).role,'adult'); assert.equal(joined.canConfigureTasks,false);
  // Joining twice stays impossible: the e-mail invitation is single use, not
  // the membership (an account may now hold several households).
  assert.equal((await rpc('join',{token:invite.token,memberName:'Again'})).error,'invalid_invitation');
  assert.equal(await recipient(invite.token),null);
  await identity(2);
  assert.equal((await rpc('join',{token:invite.token,memberName:'Reuse'})).error,'invalid_invitation');
  await identity(0);
  const revoked=await issue('user2@example.test');await rpc('revoke',{id:revoked.id});
  assert.equal(await recipient(revoked.token),null);
  const expired=await issue('user3@example.test');
  // Legacy codes cannot be listed, resolved, claimed or accepted, even before revocation.
  await db.exec(`reset role; update private.household_invites set expires_at=now()-interval '1 second' where id='${expired.id}';
   insert into private.household_invites(household_id,kind,token_hash) values('${created.householdId}','code',sha256(convert_to('${'b'.repeat(32)}','UTF8')));`);
  await db.exec(await readFile(new URL('../supabase/migrations/20261124191437_email_only_invitations.sql',import.meta.url),'utf8'));
  const legacy=(await db.query<{revoked:boolean}>("select revoked_at is not null as revoked from private.household_invites where kind='code'")).rows[0];
  assert.equal(legacy.revoked,true);
  await db.exec('set role service_role');
  for(const token of [expired.token,revoked.token,'b'.repeat(32)]) assert.equal(await claim(token,'user3@example.test'),null);
  await identity(3);
  for(const token of [expired.token,revoked.token,'b'.repeat(32)]) {assert.equal(await recipient(token),null);assert.equal((await rpc('join',{token,memberName:'Invalid'})).error,'invalid_invitation');}
  await identity(4);
  await db.query("select public.household_action('create','{\"name\":\"Other\",\"memberName\":\"Other\"}')");
  await rpc('revoke',{id:expired.id});assert.deepEqual(await rpc('list'),[]);
  await identity(0);
  const listed=await rpc('list'); assert.equal(listed.length,3);assert.equal(listed.find((i:any)=>i.id===invite.id).accepted,true);
  assert.equal(JSON.stringify(listed).includes(invite.token),false);
  await identity(2);for(let i=0;i<10;i++) await rpc('join',{token:'bad',memberName:'Attempt'});
  assert.equal((await rpc('join',{token:'bad',memberName:'Limited'})).error,'rate_limited');
  await identity(0);for(let i=0;i<16;i++) await issue(`extra${i}@example.test`);
  await assert.rejects(()=>issue('limit@example.test'),/rate_limited/);
 } finally { await db.close(); }
});
