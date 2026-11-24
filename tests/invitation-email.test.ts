import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInvitationHandler, invitationEmail } from '../server/invitations.mjs';
const env = { VITE_SUPABASE_URL:'https://test.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY:'public', APP_ORIGIN:'https://tidykinly.example', RESEND_API_KEY:'server-only',SUPABASE_SECRET_KEY:'server',INVITATION_FROM:'Tidykinly <hello@example.test>' };
const invite={id:'123',token:'abcdef',email:'guest@example.test',householdName:'House'};
test('transactional email is localized, explicit and uses fragment links',()=>{
 assert.match(invitationEmail(invite,env.APP_ORIGIN,'fr').text,/7 jours/);
 for(const language of ['fr','en']) {
  const message=invitationEmail(invite,env.APP_ORIGIN,language);
  for(const body of [message.text,message.html]) assert.doesNotMatch(body,/sans second e-mail|without another email|Si vous ne l’attendiez pas|If unexpected|nécessite votre acceptation|Joining requires your acceptance/);
 }
 assert.match(invitationEmail(invite,env.APP_ORIGIN,'en').text,/7 days/);
 assert.match(invitationEmail(invite,env.APP_ORIGIN,'fr').text,/https:\/\/tidykinly.example\/#invite=abcdef/);
});
test('email handler authenticates, authorizes, hides tokens and revokes on delivery failure',async()=>{
 const calls:any[]=[]; let allowed=true; let delivery=true; let networkCalls=0;
 const handler=createInvitationHandler(env,{
  createClient:()=>({auth:{getUser:async()=>({data:{user:{id:'owner'}}})},rpc:async(name:string,p:any)=>{calls.push(p);return allowed?{data:invite,error:null}:{error:{message:'forbidden'}}}}),
  fetch:async(url:string,options:any)=>{networkCalls++;assert.equal(url,'https://api.resend.com/emails');assert.equal(options.headers['Idempotency-Key'],'invitation/123');const payload=JSON.parse(options.body);assert.match(payload.html,/<html lang="fr"/);assert.match(payload.text,/7 jours/);return {ok:delivery};}
 });
 async function run(headers:any={authorization:'Bearer real'},method='POST') {
  let result:any; const res={setHeader(){},statusCode:0,end(body:string){result={status:this.statusCode,body:JSON.parse(body)}}};
  await handler({method,headers,body:{email:invite.email,language:'fr'}},res);return result;
 }
 assert.equal((await run({},'POST')).status,401);
 assert.equal((await run({},'GET')).status,405);
 allowed=false;assert.equal((await run()).status,403);assert.equal(networkCalls,0);
 allowed=true;assert.deepEqual((await run()).body,{sent:true});
 delivery=false;assert.equal((await run()).status,502);assert.equal(calls.at(-1).action,'revoke');
});
