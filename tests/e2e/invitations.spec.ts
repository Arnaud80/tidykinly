import { test, expect, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { requireLocalSupabase } from '../../scripts/local-target.mjs';
if(existsSync('.env.local')) process.loadEnvFile('.env.local');

test('signup, confirmation, create, email invitation and shared code join work end to end',async({page,browser,request})=>{
 test.setTimeout(90000);
 test.skip(!process.env.SUPABASE_SECRET_KEY,'Requires local Supabase');
 const url=requireLocalSupabase(process.env.VITE_SUPABASE_URL);
 const admin=createClient(url,process.env.SUPABASE_SECRET_KEY!,{auth:{persistSession:false,autoRefreshToken:false}});
 const ids:string[]=[];
 const contexts:Awaited<ReturnType<typeof browser.newContext>>[]=[];
 const suffix=randomBytes(8).toString('hex');
 const password=`Local.${randomBytes(20).toString('base64url')}!9a`;
 const emails=[`owner.${suffix}@tidykinly.invalid`,`code.${suffix}@tidykinly.invalid`,`email.${suffix}@tidykinly.invalid`];
 async function signup(p:Page,index:number) {
  await p.getByRole('button',{name:'Créer mon compte',exact:true}).first().click();
  await p.locator('#auth-form').getByLabel('Adresse e-mail').fill(emails[index]);
  const form = p.locator('#auth-form');
  await form.locator('#auth-password').fill(password);
  await form.locator('#auth-password-confirmation').fill(password);
  await p.locator('#auth-form').getByRole('button',{name:'Créer un compte',exact:true}).click();
  await expect(p.getByRole('status')).toContainText('confirmer votre compte');
  const users=await admin.auth.admin.listUsers();
  const user=users.data.users.find(u=>u.email===emails[index]);
  expect(user).toBeTruthy(); ids.push(user!.id);
  // Follow the actual signup confirmation delivered to the local mailbox.
  let messageId='';
  await expect.poll(async()=>{
   const result=await request.get(`http://127.0.0.1:55324/api/v1/search?query=${encodeURIComponent('to:'+emails[index])}`);
   const json=await result.json(); messageId=json.messages?.[0]?.ID || '';return messageId;
  }).not.toBe('');
  const mail=await (await request.get(`http://127.0.0.1:55324/api/v1/message/${messageId}`)).json();
  const confirmation=(mail.Text as string).match(/https?:\/\/[^\s<>]+\/auth\/v1\/verify[^\s<>]+/)?.[0];
  expect(confirmation).toBeTruthy();
  await p.goto(confirmation!);
  await expect(p.locator('#setup-form')).toBeVisible();
 }
 try {
  await page.goto('/'); await signup(page,0);
  await page.locator('#setup-form').getByLabel('Nom du foyer').fill('Invitation QA '+suffix);
  await page.locator('#setup-form').getByLabel('Votre prénom').fill('Owner');
  await page.locator('#setup-form').getByRole('button').click();
  await page.getByRole('button',{name:'Paramètres',exact:true}).click();
  await page.getByRole('button',{name:'Générer / renouveler le code',exact:true}).click();
  await expect(page.locator('#shared-code')).toBeVisible();
  const code=await page.locator('#shared-code').inputValue();
  await page.locator('#invite-form').getByLabel('Adresse e-mail').fill(emails[2]);
  await page.getByRole('button',{name:'Envoyer l’invitation',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Invitation envoyée');
  let invitationId='';
  await expect.poll(async()=>{
   const json=await(await request.get(`http://127.0.0.1:55324/api/v1/search?query=${encodeURIComponent('to:'+emails[2])}`)).json();
   invitationId=json.messages?.[0]?.ID||'';return invitationId;
  }).not.toBe('');
  const invitation=await(await request.get(`http://127.0.0.1:55324/api/v1/message/${invitationId}`)).json();
  const link=(invitation.Text as string).match(/http:\/\/127\.0\.0\.1:\d+\/#invite=[a-f0-9]+/)![0];
  for(const i of [1,2]) {
   const context=await browser.newContext();contexts.push(context);const guest=await context.newPage();
   await guest.goto(i===2?link:'/');
   if(i===2) {
    await expect(guest.getByRole('dialog')).toContainText('Vous avez reçu une invitation');
    // Invited guests explicitly choose their account flow.
    await guest.getByRole('dialog').getByRole('button',{name:'Créer un compte',exact:true}).click();
    await guest.locator('#auth-form').getByLabel('Adresse e-mail').fill(emails[i]);
    await guest.locator('#auth-form').getByLabel('Mot de passe',{exact:true}).fill(password);
    await guest.locator('#auth-form').getByLabel('Confirmer le mot de passe',{exact:true}).fill(password);
    await guest.locator('#auth-form').getByRole('button',{name:'Créer un compte',exact:true}).click();
    await expect(guest.getByRole('status')).toContainText('confirmer votre compte');
    const users=await admin.auth.admin.listUsers(); const user=users.data.users.find(u=>u.email===emails[i]);ids.push(user!.id);
    const confirmed=await admin.auth.admin.updateUserById(user!.id,{email_confirm:true});expect(confirmed.error).toBeNull();
    await guest.getByRole('button',{name:'Se connecter',exact:true}).click();
    await guest.locator('#auth-form').getByLabel('Adresse e-mail').fill(emails[i]);
    await guest.locator('#auth-form').getByLabel('Mot de passe',{exact:true}).fill(password);
    await guest.locator('#auth-form').getByRole('button',{name:'Se connecter',exact:true}).click();
   } else await signup(guest,i);
   await guest.locator('#join-form').getByLabel('Votre prénom').fill(i===1?'Code member':'Email member');
   if(i===1) {
    await guest.locator('#join-form').getByLabel('Code ou lien d’invitation').fill('invalid');
    await guest.locator('#join-form').getByRole('button').click();
    await expect(guest.locator('#join-error')).toContainText('Invitation invalide');
    await guest.locator('#join-form').getByLabel('Code ou lien d’invitation').fill(code);
   } else await expect(guest.locator('#join-form').getByLabel('Code ou lien d’invitation')).not.toHaveValue('');
   await guest.locator('#join-form').getByRole('button').click();
   await expect(guest.locator('.household')).toContainText('Invitation QA '+suffix);
   await guest.reload(); await expect(guest.locator('.household')).toContainText('Invitation QA '+suffix);
   await guest.getByRole('button',{name:'Paramètres',exact:true}).click();
   await expect(guest.locator('#invite-form')).toHaveCount(0);
  }
  await page.reload(); await page.getByRole('button',{name:'Paramètres',exact:true}).click();
  await expect(page.locator('.member')).toHaveCount(3);
  await expect(page.locator('.invitation-list')).toContainText('Acceptée');
  await page.getByRole('button',{name:'Générer / renouveler le code',exact:true}).click();
  await expect(page.locator('#shared-code')).not.toHaveValue(code);
 } finally {
  for(const c of contexts) await c.close();
  if(ids.length) {
   expect(ids.every(id=>/^[a-f0-9-]{36}$/.test(id))).toBe(true);
   const cleanup=spawnSync('docker',['exec','-i','supabase_db_tidykinly-local','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],{encoding:'utf8',input:`delete from private.households where id in (select household_id from private.memberships where user_id in (${ids.map(id=>`'${id}'`).join(',')}));`});
   expect(cleanup.status).toBe(0);
   for(const id of ids) expect((await admin.auth.admin.deleteUser(id)).error).toBeNull();
  }
 }
});
