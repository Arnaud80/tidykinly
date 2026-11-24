import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInvitationSignupHandler } from '../server/invitation-signup.mjs';
test('invited signup confirms only a live matching recipient and never modifies existing accounts',async()=>{
 let claim:any={email:'guest@example.test'}, duplicate=false, created=0, calls=0;
 const handler=createInvitationSignupHandler({VITE_SUPABASE_URL:'http://127.0.0.1:55321',SUPABASE_SECRET_KEY:'server',VITE_APP_ENV:'preprod'},{
  createClient:()=>({rpc:async(name:string,args:any)=>{calls++;assert.equal(name,'household_invitation_signup_claim');assert.equal(args.address,'guest@example.test');return {data:claim};},auth:{admin:{createUser:async(args:any)=>{created++;assert.equal(args.email_confirm,true);assert.equal(args.email,'guest@example.test');assert.deepEqual(args.user_metadata,{language:'en'});return duplicate?{error:{message:'already exists'}}:{data:{user:{id:'new'}}};}}}})
 });
 async function run(body:any={token:'a'.repeat(32),email:'guest@example.test',password:'Example!123',language:'en'},method='POST'){
  let result:any;const res={statusCode:0,setHeader(){},end(s:string){result={status:this.statusCode,body:JSON.parse(s)}}};await handler({method,body},res);return result;
 }
 assert.equal((await run(undefined,'GET')).status,405);
 assert.equal((await run({token:'bad'})).status,400);assert.equal(calls,0);
 claim=null;assert.equal((await run()).status,403);assert.equal(created,0);
 claim={email:'guest@example.test'};assert.deepEqual((await run()).body,{created:true});
 duplicate=true;assert.deepEqual(await run(),{status:409,body:{error:'signup_failed'}});
 assert.equal((await run({token:'a'.repeat(32),email:'guest@example.test',password:'x'.repeat(73)})).status,400);
});
