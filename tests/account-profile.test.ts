import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
test('account profile updates only self; household rename is owner-only and isolated',async()=>{
 const db=new PGlite(), ids=['10000000-0000-4000-8000-000000000000','20000000-0000-4000-8000-000000000000','30000000-0000-4000-8000-000000000000'];
 try{
  await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ${ids.map(id=>`('${id}')`).join(',')};create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`);
  for(const name of ['schema.sql','account-profile.sql'])await db.exec(await readFile(`supabase/${name}`,'utf8'));
  const identity=async(id:string)=>db.exec(`reset role;select set_config('request.jwt.claim.sub','${id}',false);set role authenticated`);
  const action=async(name:string,payload:unknown)=>(await db.query<{data:any}>('select public.household_action($1,$2::jsonb) data',[name,JSON.stringify(payload)])).rows[0].data;
  const profile=async(payload:unknown)=>(await db.query<{data:any}>('select public.account_profile($1::jsonb) data',[JSON.stringify(payload)])).rows[0].data;
  await identity(ids[0]);let first=await action('create',{name:'First',memberName:'Owner'});first=await action('member',{name:'Adult',role:'adult'});
  await db.exec(`reset role;update private.memberships set user_id='${ids[1]}' where id='${first.members[1].id}';`);
  await identity(ids[2]);const second=await action('create',{name:'Other',memberName:'Other'});
  await identity(ids[0]);const renamed=await profile({firstName:'New owner',householdName:'New home',memberId:first.members[1].id,householdId:second.householdId});assert.equal(renamed.name,'New home');assert.equal(renamed.members[0].name,'New owner');assert.equal(renamed.members[1].name,'Adult');assert.deepEqual(renamed.completions,first.completions);assert.deepEqual(renamed.tasks,first.tasks);
  await identity(ids[1]);await assert.rejects(()=>profile({firstName:'Adult',householdName:'Wrong'}),/forbidden/);const own=await profile({firstName:'Alex'});assert.equal(own.name,'New home');assert.equal(own.members[1].name,'Alex');assert.equal(own.members[0].name,'New owner');await assert.rejects(()=>profile({firstName:' '}),/invalid_name/);
  await identity(ids[2]);const other=(await db.query<{data:any}>('select public.household_snapshot() data')).rows[0].data;assert.equal(other.name,'Other');
  await db.exec('reset role;set role anon');await assert.rejects(()=>profile({firstName:'No'}),/permission denied/);
 }finally{await db.close();}
});
