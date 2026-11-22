import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
const users=[1,2,3,4].map(i=>`${i}0000000-0000-4000-8000-000000000000`);
let sequence=10;
const request=()=>`90000000-0000-4000-8000-${String(sequence++).padStart(12,'0')}`;
test('custom images enforce owners, household isolation, idempotency, cooldown and atomic spend reservations',async()=>{
 const db=new PGlite();
 try {
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth;
   create table auth.users(id uuid primary key); insert into auth.users values ${users.map(id=>`('${id}')`).join(',')};
   create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
   grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
  for(const file of ['schema.sql','house-images.sql'])await db.exec(await readFile(new URL(`../supabase/${file}`,import.meta.url),'utf8'));
  const identity=async(i:number)=>db.exec(`reset role; select set_config('request.jwt.claim.sub','${users[i]||''}',false); set role authenticated;`);
  const action=async(name:string,payload:unknown={})=>(await db.query<{data:any}>('select public.house_image_action($1,$2::jsonb) data',[name,JSON.stringify(payload)])).rows[0].data;
  const worker=async(name:string,payload:unknown)=>{
   await db.exec('reset role; set role service_role');
   return(await db.query<{data:any}>('select public.house_image_worker($1,$2::jsonb) data',[name,JSON.stringify(payload)])).rows[0].data;
  };
  await identity(0);
  const first=(await db.query<{data:any}>(`select public.household_action('create','{"name":"First","memberName":"Owner"}') data`)).rows[0].data;
  const added=(await db.query<{data:any}>(`select public.household_action('member','{"name":"Adult","role":"adult"}') data`)).rows[0].data;
  await db.exec(`reset role; update private.memberships set user_id='${users[2]}' where id='${added.members[1].id}';`);
  await identity(1);
  await db.query(`select public.household_action('create','{"name":"Second","memberName":"Other"}')`);
  await db.exec('reset role;set role anon');await assert.rejects(()=>action('status'),/permission denied/);
  await identity(2);
  await assert.rejects(()=>db.query('select * from private.house_image_jobs'),/permission denied/);
  await assert.rejects(()=>db.query("select public.house_image_worker('reserve','{}')"),/permission denied/);
  await assert.rejects(()=>action('builtin',{theme:'modern'}),/forbidden/);
  await assert.rejects(()=>worker('reserve',{userId:users[2],requestId:request(),budgetCents:100}),/forbidden/);
  const id=request();
  const job=await worker('reserve',{userId:users[0],requestId:id,budgetCents:14});
  assert.equal(job.householdId,first.householdId);
  const duplicate=await worker('reserve',{userId:users[0],requestId:id,budgetCents:14});
  assert.equal(duplicate.id,job.id);assert.equal(duplicate.existing,true);
  await assert.rejects(()=>worker('reserve',{userId:users[0],requestId:request(),budgetCents:14}),/generation_pending/);
  await assert.rejects(()=>worker('finish',{id:job.id,path:'foreign/object.png',success:true}),/invalid_image/);
  await worker('finish',{id:job.id,path:`${job.householdId}/${job.id}.png`,success:true});
  await assert.rejects(()=>worker('reserve',{userId:users[0],requestId:request(),budgetCents:100}),/generation_cooldown/);
  await identity(1);await assert.rejects(()=>action('apply',{id:job.id}),/invalid_image/);
  await assert.rejects(()=>worker('resolve',{userId:users[1],id:job.id}),/forbidden/);
  await assert.rejects(()=>worker('resolve',{userId:users[2],id:job.id}),/forbidden/);
  await identity(0);const applied=await action('apply',{id:job.id});assert.equal(applied.customHouseImageId,job.id);
  await identity(2);const status=await action('status');assert.equal(status.activeId,job.id);assert.equal(status.candidate,null);
  assert.equal((await worker('resolve',{userId:users[2],id:job.id})).path,`${job.householdId}/${job.id}.png`);
  await identity(0);const builtin=await action('builtin',{theme:'modern'});assert.equal(builtin.theme,'modern');assert.equal(builtin.customHouseImageId,undefined);
  const other=await worker('reserve',{userId:users[1],requestId:request(),budgetCents:14});
  await worker('finish',{id:other.id,success:false});
  await assert.rejects(()=>worker('reserve',{userId:users[1],requestId:request(),budgetCents:14}),/generation_budget/);
  for(let i=0;i<2;i++){const failed=await worker('reserve',{userId:users[1],requestId:request(),budgetCents:100});await worker('finish',{id:failed.id,success:false});}
  await assert.rejects(()=>worker('reserve',{userId:users[1],requestId:request(),budgetCents:100}),/generation_rate_limited/);
 }finally{await db.close();}
});
