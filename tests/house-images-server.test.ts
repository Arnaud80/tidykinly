import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHouseImageHandler, generateGoogleHouse, GOOGLE_IMAGE_MODEL, validateDescription } from '../server/house-images.mjs';
const png='iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGNImRZFEmIY1TCqYfhqAADLiFQQhj03uAAAAABJRU5ErkJggg==';
const env={VITE_SUPABASE_URL:'http://127.0.0.1:55321',VITE_SUPABASE_PUBLISHABLE_KEY:'public',SUPABASE_SECRET_KEY:'secret',VITE_APP_ENV:'preprod',GOOGLE_IMAGE_API_KEY:'google-server-secret',HOUSE_IMAGE_ENABLED:'true',HOUSE_IMAGE_MONTHLY_BUDGET_USD:'5'};
const description='A warm brick house with a garden and a tiled roof.';
const requestId='90000000-0000-4000-8000-000000000001';
test('Google REST request is bounded and returns only validated PNG data',async()=>{
 const bytes=await generateGoogleHouse(description,'secret',async(url:string,options:any)=>{
  assert.ok(url.endsWith(`${GOOGLE_IMAGE_MODEL}:generateContent`));
  assert.equal(options.headers['x-goog-api-key'],'secret');
  const body=JSON.parse(options.body);assert.equal(body.generationConfig.maxOutputTokens,2048);assert.equal(body.generationConfig.candidateCount,1);assert.equal(body.generationConfig.imageConfig.imageSize,'1K');assert.equal(body.tools,undefined);
  return new Response(JSON.stringify({candidates:[{content:{parts:[{inlineData:{mimeType:'image/png',data:png}}]}}]}));
 });
 assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 await assert.rejects(()=>generateGoogleHouse(description,'x',async()=>new Response('{}')),/generation_failed/);
 for(const value of ['too short','house at 9 rue Leon Stien','A house, contact alice@example.test'])assert.throws(()=>validateDescription(value));
});
test('server checks auth, configuration and membership before reserving or charging; retries do not regenerate',async()=>{
 let owner=true,configured=true,existing=false,fail=false;let generations=0;const calls:any[]=[];
 const factory=(url:string,key:string)=>key==='secret'?{
  rpc:async(name:string,p:any)=>{calls.push(p);return{data:p.action==='reserve'?{id:'job',householdId:'home',existing}:p.action==='resolve'?{path:'home/job.png'}:{}};},
  storage:{from:()=>({upload:async()=>({error:null}),createSignedUrl:async()=>({data:{signedUrl:'https://example.test/private'}})})}
 }:{auth:{getUser:async()=>({data:{user:{id:'owner'}}})},rpc:async()=>({data:{owner,activeId:null,candidate:null}})};
 const generate=async()=>{generations++;if(fail)throw new Error('failed');return Buffer.from(png,'base64');};
 async function run(options:any={}) {
  let result:any;const res={statusCode:0,setHeader(){},end(body:string){result={status:this.statusCode,data:JSON.parse(body)}}};
  const handler=createHouseImageHandler({...env,HOUSE_IMAGE_ENABLED:configured?'true':'false'},{createClient:factory,generate});
  await handler({method:'POST',headers:{authorization:'Bearer user'},body:{description,confirmed:true,requestId},...options},res);return result;
 }
 assert.equal((await run({headers:{}})).status,401);assert.equal(generations,0);
 owner=false;assert.equal((await run()).status,403);assert.equal(calls.length,0);
 owner=true;configured=false;assert.equal((await run()).status,503);assert.equal(calls.length,0);
 configured=true;assert.equal((await run({body:{description,requestId,confirmed:false}})).status,400);
 assert.equal((await run()).status,200);assert.equal(generations,1);assert.equal(calls[0].payload.budgetCents,500);assert.equal(calls.at(-1).action,'finish');
 existing=true;assert.equal((await run()).status,200);assert.equal(generations,1);
 existing=false;fail=true;assert.equal((await run()).status,502);assert.equal(calls.at(-1).payload.success,false);
});
