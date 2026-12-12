import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { requireLocalSupabase } from '../../scripts/local-target.mjs';
if (existsSync('.env.local')) process.loadEnvFile('.env.local');

for (const language of ['fr', 'en']) {
 const fr = language === 'fr';
 test(`recovery request keeps fields on failure and offers only sign-in after sending (${language})`, { tag: language === 'en' ? '@en-flow' : [] }, async ({page}) => {
  await page.addInitScript(l => localStorage.setItem('tidykinly.lang', l), language);
  await page.goto('/');
  await page.locator('[data-open=signup]').first().click();
  await expect(page.locator('[data-recovery-request]')).toHaveCount(0);
  await page.locator('[data-close]').click();
  await page.locator('[data-open=auth]').first().click();
  await page.locator('#auth-email').fill('prefilled@example.test');
  await page.locator('#auth-password').fill('Never.Transfer.This.Password!42');
  await page.locator('[data-recovery-request]').click();
  const form = page.locator('#recovery-form');
  await expect(form.locator('[name=email]')).toHaveValue('prefilled@example.test');
  await expect(form.locator('[name=password]')).toHaveCount(0);
  // The suggested address stays editable before submitting or retrying.
  await form.locator('[name=email]').fill('unknown@example.test');
  const input = await form.locator('[name=email]').elementHandle();
  let calls = 0;
  let release: () => void;
  const sending = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/auth/v1/recover*', async route => {
   calls++;
   if (calls === 2) await sending;
   expect(route.request().postDataJSON().email).toBe('unknown@example.test');
   expect(new URL(route.request().url()).searchParams.get('redirect_to')).toContain(`flow=recovery&lang=${language}`);
   await route.fulfill({status: calls === 1 ? 429 : 200, contentType:'application/json', body: calls === 1 ? JSON.stringify({code:'over_email_send_rate_limit',msg:'private provider detail'}) : '{}'});
  });
  await form.locator('[type=submit]').click();
  await expect(form.locator('[role=alert]')).toContainText(fr ? 'Envoi impossible' : 'Unable to send');
  expect(await input!.evaluate(n => n.isConnected && n === document.querySelector('#recovery-email'))).toBe(true);
  await expect(form.locator('[name=email]')).toHaveValue('unknown@example.test');
  await form.locator('[type=submit]').click();
  await expect(form.locator('[type=submit]')).toBeDisabled();
  await expect(page.locator('[data-recovery-back]')).toBeDisabled();
  await form.dispatchEvent('submit');
  expect(calls).toBe(2);
  release!();
  await expect(page.getByRole('dialog')).toContainText(fr ? 'Si un compte correspond'  : 'If an account matches');
  await expect(page.locator('[data-recovery-request]')).toHaveCount(0);
  await page.locator('[data-recovery-back]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#auth-form')).toBeVisible();
  await page.locator('[data-recovery-request]').click();
  await expect(page.locator('#recovery-email')).toHaveValue('');
 });

 test(`invalid or expired recovery never uses an ordinary session (${language})`, { tag: language === 'en' ? '@en-flow' : [] }, async ({page}) => {
  await page.goto(`/?flow=recovery&lang=${language}#error=access_denied&error_code=otp_expired&error_description=untrusted`);
  await expect(page.getByRole('dialog')).toContainText(fr ? 'Lien invalide ou expiré' : 'Invalid or expired link');
  expect(page.url()).not.toContain('untrusted');
  await expect(page.locator('#recovery-password')).toHaveCount(0);
  await page.locator('[data-recovery-request]').click();
  await expect(page.locator('#recovery-email')).toBeVisible();
  await expect(page.locator('#recovery-email')).toHaveValue('');
 });

 test(`real email recovery changes only the target account and requires explicit sign-in (${language})`, { tag: language === 'en' ? '@en-flow' : [] }, async ({page, request, browser}, info) => {
  test.skip(!process.env.SUPABASE_SECRET_KEY, 'Requires local Supabase');
  const url = requireLocalSupabase(process.env.VITE_SUPABASE_URL);
  const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, {auth:{persistSession:false,autoRefreshToken:false}});
  const publicKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY!;
  const client = createClient(url, publicKey, {auth:{persistSession:false,autoRefreshToken:false}});
  const email=`recovery.${randomUUID()}@tidykinly.invalid`, oldPassword='Local.Previous.Password!42', newPassword='Local.New.Password!43';
  const created = await admin.auth.admin.createUser({email,password:oldPassword,email_confirm:true,user_metadata:{language}});
  expect(created.error).toBeNull();
  const userId=created.data.user!.id;
  const other = await admin.auth.admin.createUser({email:`other.${randomUUID()}@tidykinly.invalid`,password:oldPassword,email_confirm:true});
  expect(other.error).toBeNull();
  const otherId = other.data.user!.id;
  const invite='e'.repeat(32);
  const second = await browser.newContext({baseURL:'http://127.0.0.1:4173',viewport:page.viewportSize()!});
  try {
   await page.addInitScript(({language,invite}) => { localStorage.setItem('tidykinly.lang',language); localStorage.setItem('tidykinly.invitation',invite); },{language,invite});
   await page.goto('/');
   // Pending invitation choice retains access to ordinary sign-in and recovery.
   await page.locator('dialog [data-open=auth]').click();
   await page.locator('#auth-email').fill(email);
   await page.locator('[data-recovery-request]').click();
   await expect(page.locator('#recovery-email')).toHaveValue(email);
   await page.locator('#recovery-form [type=submit]').click();
   await expect(page.getByRole('dialog')).toContainText(fr?'Vérifiez votre messagerie':'Check your inbox');
   let messageId='';
   await expect.poll(async()=>{
    const result=await (await request.get(`http://127.0.0.1:55324/api/v1/search?query=${encodeURIComponent('to:'+email)}`)).json();
    messageId=result.messages?.[0]?.ID||'';return messageId;
   }).not.toBe('');
   const mail=await (await request.get(`http://127.0.0.1:55324/api/v1/message/${messageId}`)).json();
   expect(mail.Subject).toBe(fr?'Tidykinly — Réinitialisez votre mot de passe':'Tidykinly — Reset your password');
   expect(mail.HTML).toContain(`<html lang="${language}"`);
   const link=mail.HTML.match(/href="([^"]*\/auth\/v1\/verify[^\"]*)"/)?.[1].replaceAll('&amp;','&');
   expect(link).toBeTruthy();
   // Opening in another browser proves no initiating-tab state is required.
   const reset=await second.newPage();
   if (info.project.name === 'desktop') {
    await reset.goto('/');
    await reset.evaluate(async credentials => {
     const {supabase}=await import('/src/api.ts');
     const {error}=await supabase!.auth.signInWithPassword(credentials);
     if(error) throw error;
    },{email:other.data.user!.email!,password:oldPassword});
   }
   await reset.goto(link!);
   await expect(reset.locator('#recovery-password')).toBeVisible();
   await expect(reset.locator('.recovery-account')).toHaveText(`${fr ? 'Compte concerné :' : 'Account:'} ${email}`);
   await expect(reset.locator('.recovery-account')).not.toContainText(other.data.user!.email!);
   expect(reset.url()).not.toMatch(/access_token|refresh_token|flow=recovery/);
   const storedAccount=await reset.evaluate(()=>{
    const key=Object.keys(localStorage).find(k=>k.includes('auth-token'));
    return key ? JSON.parse(localStorage.getItem(key)!).user.id : null;
   });
   expect(storedAccount).toBe(info.project.name === 'desktop' ? otherId : null);
   expect(await reset.evaluate(()=>localStorage.getItem('tidykinly.recovery'))).toBeNull();
   await reset.evaluate(() => {
    (window as any).recoveryRemoved = false;
    const input=document.querySelector('#recovery-password')!;
    new MutationObserver(records=>{
     if(records.some(record=>Array.from(record.removedNodes).some(node=>node===input || node.contains(input)))) (window as any).recoveryRemoved=true;
    }).observe(document.body,{subtree:true,childList:true});
   });
   const passwordInput=await reset.locator('#recovery-password').elementHandle();
   await reset.locator('#recovery-password').fill(newPassword);
   await reset.locator('#recovery-confirmation').fill('Wrong.Password!42');
   await reset.locator('#recovery-form [type=submit]').click();
   await expect(reset.locator('#password-error')).toContainText(fr?'ne correspondent pas':'do not match');
   await reset.locator('#recovery-confirmation').fill(newPassword);
   const toggle=reset.locator('[aria-controls=recovery-password]');
   await toggle.focus();await reset.keyboard.press('Enter');
   await expect(toggle).toHaveAttribute('aria-pressed','true');
   await expect(reset.locator('#recovery-password')).toHaveAttribute('type','text');
   await expect(reset.locator('#recovery-password')).toHaveAttribute('autocomplete','new-password');
   await reset.keyboard.press('Enter');
   // Simulate a transient update failure and verify retry retains the actual nodes.
   await reset.route('**/auth/v1/user', async route=>{
    if(route.request().method()==='PUT') await route.fulfill({status:500,contentType:'application/json',body:JSON.stringify({msg:'temporary failure'})});
    else await route.continue();
   });
   await reset.locator('#recovery-form [type=submit]').click();
   await expect(reset.locator('#password-error')).toContainText(fr?'Modification impossible':'Unable to change');
   expect(await passwordInput!.evaluate(n=>n.isConnected && n===document.querySelector('#recovery-password'))).toBe(true);
   await expect(reset.locator('#recovery-password')).toHaveValue(newPassword);
   expect(await reset.evaluate(()=>(window as any).recoveryRemoved)).toBe(false);
   await reset.unroute('**/auth/v1/user');
   expect(await reset.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   await reset.getByRole('dialog').screenshot({path:`test-results/recovery-reset-${language}-${info.project.name}.png`});
   await reset.locator('#recovery-form [type=submit]').click();
   await expect(reset.getByRole('dialog')).toContainText(fr?'Mot de passe modifié':'Password changed');
   await expect(reset.locator('#setup-form')).toHaveCount(0);
   await reset.locator('[data-recovery-back]').click();
   await expect(reset.locator('#auth-form')).toBeVisible();
   expect(await reset.evaluate(()=>{
    const key=Object.keys(localStorage).find(k=>k.includes('auth-token'));
    return key ? JSON.parse(localStorage.getItem(key)!).user.id : null;
   })).toBe(info.project.name === 'desktop' ? otherId : null);
   // Server verifies the old credential is refused and the new one works.
   expect((await client.auth.signInWithPassword({email,password:oldPassword})).error).not.toBeNull();
   expect((await client.auth.signInWithPassword({email,password:newPassword})).error).toBeNull();
   await client.auth.signOut();
   expect(await page.evaluate(()=>localStorage.getItem('tidykinly.invitation'))).toBe(invite);
   // A used verification link has no authority to reset again.
   await reset.goto(link!);
   await expect(reset.getByRole('dialog')).toContainText(fr?'Lien invalide ou expiré':'Invalid or expired link');
  } finally {
   await second.close();
   await admin.auth.admin.deleteUser(userId);
   await admin.auth.admin.deleteUser(otherId);
  }
 });
}
