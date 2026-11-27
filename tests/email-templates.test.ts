import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { emailKinds, notificationEmail } from '../server/email-templates.mjs';
import { createInvitationHandler } from '../server/invitations.mjs';

const origin = 'https://tidykinly.example';
for (const kind of emailKinds) for (const language of ['fr','en']) {
 test(`${kind} provides localized accessible HTML and text (${language})`, () => {
  const email = notificationEmail({ kind, language, origin, actionUrl: `${origin}/#action`, preferencesUrl: `${origin}/#settings` });
  assert.match(email.html, new RegExp(`<html lang="${language}"`));
  assert.match(email.html, /role="presentation"/);
  assert.match(email.html, />tidykinly<\/span>/);
  assert.ok(!email.html.includes('<img '));
  assert.equal((email.html.match(/<h1 /g)||[]).length,1);
  assert.ok(email.text.includes(`${origin}/#action`));
  assert.ok(Buffer.byteLength(email.html)<102_000);
  assert.ok(!/display:flex|display:grid|<svg|<script/.test(email.html));
 });
}
test('escapes all household and task content, preserves fragment tokens and refuses unsafe links',()=>{
 const email=notificationEmail({kind:'invitation',origin,actionUrl:origin+'/#invite=secret',householdName:'<img src=x onerror=alert(1)>',recipientEmail:'guest@example.test',details:['<script>alert(1)</script>']});
 assert.ok(!email.html.includes('<img src=x'));
 assert.equal((email.html.match(/<img /g)||[]).length,0);
 assert.ok(!email.html.includes('<script'));
 assert.ok(email.html.includes('&lt;img'));
 assert.ok(email.text.includes('#invite=secret'));
 for(const actionUrl of ['javascript:alert(1)','data:text/html,evil','file:///tmp/a']) assert.throws(()=>notificationEmail({kind:'confirmation',origin,actionUrl}));
 assert.throws(()=>notificationEmail({kind:'unknown',origin}));
 for(const kind of ['reminder','summary']) assert.throws(()=>notificationEmail({kind,origin}),/preferences/);
});
test('Auth exports preserve Supabase links and language branches',async()=>{
 for(const kind of ['confirmation','recovery','email_change']) {
  const html=await readFile(`supabase/templates/${kind}.html`,'utf8');
  assert.ok(html.startsWith('{{ if eq .Data.language "en" }}'));
  assert.match(html,/href="{{ .ConfirmationURL }}"/);
  assert.match(html,/href="{{ .SiteURL }}\/#privacy"/);
  assert.ok(!html.includes('.invalid'));
 }
});
test('local delivery captures HTML and plain text without calling Resend',async()=>{
 let payload:any;
 const handler=createInvitationHandler({VITE_APP_ENV:'preprod',VITE_SUPABASE_URL:'http://127.0.0.1:55321',SUPABASE_SECRET_KEY:'server',VITE_SUPABASE_PUBLISHABLE_KEY:'public'}, {
  createClient:()=>({auth:{getUser:async()=>({data:{user:{id:'owner'}}})},rpc:async()=>({data:{id:'id',email:'guest@example.test',token:'private',householdName:'Home'}})}),
  fetch:async(url:string,options:any)=>{assert.equal(url,'http://127.0.0.1:55324/api/v1/send');assert.equal(options.headers.Authorization,undefined);payload=JSON.parse(options.body);return {ok:true};}
 });
 const res={statusCode:0,setHeader(){},end(body:string){assert.deepEqual(JSON.parse(body),{sent:true});}};
 await handler({method:'POST',headers:{authorization:'Bearer session'},body:{email:'guest@example.test',language:'en'}},res);
 assert.equal(res.statusCode,200);assert.match(payload.HTML,/<html lang="en"/);assert.match(payload.Text,/7 days/);
});

test('production confirmation template matches the shared export', async () => {
 const source = await readFile('supabase/templates/confirmation.html', 'utf8');
 const production = await readFile('infrastructure/production/supabase/templates/confirmation.html', 'utf8');
 assert.equal(production, source);
});

test('Auth subjects use the same language selection and copy as their bodies', async () => {
 const local = await readFile('supabase/config.toml', 'utf8');
 const production = await readFile('infrastructure/production/supabase/config.toml', 'utf8');
 for (const kind of ['confirmation','recovery','email_change']) {
  const subject = `{{ if eq .Data.language "en" }}Tidykinly — ${notificationEmail({kind,language:'en',origin}).subject}{{ else }}Tidykinly — ${notificationEmail({kind,language:'fr',origin}).subject}{{ end }}`;
  const block = `[auth.email.template.${kind}]\nsubject = ${JSON.stringify(subject)}`;
  assert.ok(local.includes(block));
  if (['confirmation', 'recovery'].includes(kind)) assert.ok(production.includes(block));
 }
});

test("production recovery template matches the shared export", async () => {
 assert.equal(await readFile("infrastructure/production/supabase/templates/recovery.html", "utf8"), await readFile("supabase/templates/recovery.html", "utf8"));
});
