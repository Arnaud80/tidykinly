import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { requireLocalSupabase } from '../../scripts/local-target.mjs';
if (existsSync('.env.local')) process.loadEnvFile('.env.local');

for (const language of ['fr', 'en']) test(`signup delivers a single-language subject and body (${language})`, async ({page, request}) => {
 test.skip(!process.env.SUPABASE_SECRET_KEY, 'Requires local Supabase');
 const url = requireLocalSupabase(process.env.VITE_SUPABASE_URL);
 const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, {auth:{persistSession:false,autoRefreshToken:false}});
 const email = `locale.${randomUUID()}@tidykinly.invalid`;
 let userId: string | undefined;
 try {
  await page.addInitScript(l => localStorage.setItem('tidykinly.lang', l), language);
  await page.goto('/');
  await page.locator('[data-open="signup"]').first().click();
  const form = page.locator('#auth-form');
  await form.locator('[name=email]').fill(email);
  await form.locator('[name=password]').fill('Local.Locale.Test!42');
  await form.locator('[name=confirmPassword]').fill('Local.Locale.Test!42');
  const response = page.waitForResponse(r => r.url().includes('/auth/v1/signup'));
  await form.locator('[type=submit]').click();
  const result = await (await response).json();
  userId = result.id || result.user?.id;
  expect(userId).toBeTruthy();
  let messageId = '';
  await expect.poll(async () => {
   const messages = await (await request.get(`http://127.0.0.1:55324/api/v1/search?query=${encodeURIComponent('to:'+email)}`)).json();
   messageId = messages.messages?.[0]?.ID || '';
   return messageId;
  }).not.toBe('');
  const mail = await (await request.get(`http://127.0.0.1:55324/api/v1/message/${messageId}`)).json();
  expect(mail.Subject).toBe(language === 'fr' ? 'Tidykinly — Confirmez votre adresse e-mail' : 'Tidykinly — Confirm your email address');
  expect(mail.HTML).toContain(`<html lang="${language}"`);
  expect(mail.HTML).toContain(language === 'fr' ? 'Confirmer mon adresse' : 'Confirm my email');
  expect(mail.HTML).not.toContain(language === 'fr' ? 'Confirm my email' : 'Confirmer mon adresse');
 } finally {
  if (userId) expect((await admin.auth.admin.deleteUser(userId)).error).toBeNull();
 }
});
