import {test,expect} from '@playwright/test';
for(const language of ['fr','en'])for(const signup of [true,false])test(`password manager fields survive errors and same-flow refresh (${language}, ${signup?'signup':'login'})`,async({page})=>{
 await page.addInitScript(l=>localStorage.setItem('tidykinly.lang',l),language);
 const trace: string[] = [];
 page.on('console', message => { if (message.text().startsWith('[signup-trace]')) trace.push(message.text()); });
 await page.goto('/?auth-trace');
 const opener=page.locator(signup?'[data-open="signup"]':'[data-open="auth"]:not([data-auth-invitation])').first();
 await opener.click();
 const form=page.locator('#auth-form');
 const original=await form.elementHandle();
 await expect(form).toHaveAttribute('name',signup?'tidykinly-signup':'tidykinly-signin');
 await expect(form.locator('[name=email]')).toHaveAttribute('autocomplete','username');
 await expect(form.locator('[name=email]')).toHaveAttribute('id','auth-email');
 await expect(form.locator('[name=password]')).toHaveAttribute('id','auth-password');
 await form.locator('[name=email]').fill('password-manager@example.test');
 await form.locator('[name=password]').fill('Generated.QA.Password!42');
 if(signup)await form.locator('[name=confirmPassword]').fill('Generated.QA.Password!42');
 await form.evaluate(form=>{
  (window as any).__authFormRemovals=0;
  const observer=new MutationObserver(records=>{
   for(const record of records)for(const removed of record.removedNodes)
    if(removed===form || removed.contains(form)) (window as any).__authFormRemovals++;
  });
  observer.observe(document.querySelector('#app')!,{childList:true,subtree:true});
 });
 // Simulate a same-flow UI refresh while the browser owns the generated fields.
 await opener.dispatchEvent('click');
 expect(await page.evaluate(()=>(window as any).__authFormRemovals)).toBe(0);
 expect(await form.evaluate((current,previous)=>current===previous,original)).toBe(true);
 await expect(form.locator('[name=password]')).toHaveValue('Generated.QA.Password!42');
 let requests=0;
 await page.route('**/auth/v1/'+(signup?'signup':'token')+'**',async route=>{
  requests++;
  expect(route.request().postDataJSON().email).toBe('password-manager@example.test');
  await route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({code:'validation_failed',msg:'Temporary QA failure'})});
 });
 await form.locator('[type=submit]').click();
 await expect(form.locator('[role=alert]')).not.toBeEmpty();
 expect(await form.evaluate((current,previous)=>current===previous,original)).toBe(true);
 await expect(form.locator('[name=email]')).toHaveValue('password-manager@example.test');
 await expect(form.locator('[name=password]')).toHaveValue('Generated.QA.Password!42');
 if(signup)await expect(form.locator('[name=confirmPassword]')).toHaveValue('Generated.QA.Password!42');
 await form.locator('[type=submit]').click();
 await expect.poll(()=>requests).toBe(2);
 expect(await page.evaluate(()=>(window as any).__authFormRemovals)).toBe(0);

 expect(await page.evaluate(()=>Object.values(localStorage).some(v=>v.includes('Generated.QA.Password!42')))).toBe(false);
 await page.locator('[data-close]').click();
 await opener.click();
 await expect(page.locator('#auth-form [name=password]')).toHaveValue('');
 if (signup) {
  expect(trace).toContain('[signup-trace] submit same form email=true password=true confirmation=true');
  expect(trace.join(' ')).not.toMatch(/Generated\.QA|password-manager@example/);
 } else expect(trace).toEqual([]);
 await original?.dispose();
});

for (const language of ['fr', 'en']) for (const signup of [true, false]) test(`password visibility preserves autofill fields (${language}, ${signup ? 'signup' : 'login'})`, { tag: language === 'en' ? '@en-flow' : [] }, async ({page}, info) => {
 await page.addInitScript(l => localStorage.setItem('tidykinly.lang', l), language);
 await page.goto('/');
 await page.locator(signup ? '[data-open="signup"]' : '[data-open="auth"]:not([data-auth-invitation])').first().click();
 const form = page.locator('#auth-form');
 await form.locator('[name=email]').fill('visibility@example.test');
 const fields = signup ? ['auth-password', 'auth-password-confirmation'] : ['auth-password'];
 await form.evaluate(form => {
  (window as any).__authFormRemovals = 0;
  new MutationObserver(records => {
   for (const record of records) for (const removed of record.removedNodes)
    if (removed === form || removed.contains(form)) (window as any).__authFormRemovals++;
  }).observe(document.querySelector('#app')!, {childList:true, subtree:true});
 });
 for (const id of fields) {
  const input = form.locator(`#${id}`);
  const original = await input.elementHandle();
  // Assign browser-owned values without framework input events.
  await input.evaluate((field: HTMLInputElement) => { field.value = 'Autofilled.QA!42'; });
  const toggle = form.locator(`[aria-controls="${id}"]`);
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(input).toHaveAttribute('type', 'text');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle).toHaveAccessibleName(new RegExp(language === 'fr' ? '^Masquer:' : '^Hide:'));
  await expect(toggle.locator('svg[aria-hidden="true"]')).toHaveCount(1);
  await expect(toggle).toHaveText('');
  expect(await input.evaluate((current, previous) => current === previous, original)).toBe(true);
  await expect(input).toHaveValue('Autofilled.QA!42');
  await page.screenshot({path:`test-results/password-visible-${language}-${signup}-${info.project.name}-${id}.png`,fullPage:true});
  await page.keyboard.press('Space');
  await expect(input).toHaveAttribute('type', 'password');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(input).toHaveAttribute('autocomplete', signup ? 'new-password' : 'current-password');
  await expect(input).toHaveValue('Autofilled.QA!42');
  await original?.dispose();
 }
 expect(await page.evaluate(() => (window as any).__authFormRemovals)).toBe(0);
 await expect(form.locator('[name=email]')).toHaveValue('visibility@example.test');
 expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const language of ['fr', 'en'] as const) test(`dialog focus is not stolen by a delayed render (${language})`, async ({ page }) => {
 await page.addInitScript(l => localStorage.setItem('tidykinly.lang', l), language);
 await page.goto('/');
 await page.locator('[data-open="signup"]').first().click();
 const form = page.locator('#auth-form');
 await expect(form).toBeVisible();
 await expect(form).toHaveAttribute('data-language', language);
 expect(await page.evaluate(() => (document.activeElement as HTMLElement)?.id)).toBe('auth-email');
 const now = new Date();
 await page.clock.install({ time: now });
 await page.clock.pauseAt(new Date(now.getTime() + 1000));
 try {
  // Re-render in another language while virtual time is paused. Both the
  // language change and initial focus must happen synchronously; the old
  // deferred callback would move focus back to email after this input.
  const nextLanguage = language === 'fr' ? 'en' : 'fr';
  const rerendered = await page.evaluate(() => {
   (document.querySelector('#language') as HTMLElement).click();
   return {
    language: document.querySelector('#auth-form')?.getAttribute('data-language'),
    active: (document.activeElement as HTMLElement)?.id,
   };
  });
  expect(rerendered).toEqual({ language: nextLanguage, active: 'auth-email' });
  await page.evaluate(() => {
   const field = document.querySelector<HTMLInputElement>('#auth-password')!;
   field.focus();
   field.value = 'Focus.QA!42';
  });
  await page.clock.runFor(50);
  const state = await page.evaluate(() => ({
   active: (document.activeElement as HTMLElement)?.id,
   email: (document.querySelector('#auth-email') as HTMLInputElement).value,
   password: (document.querySelector('#auth-password') as HTMLInputElement).value,
  }));
  expect(state.active).toBe('auth-password');
  expect(state.email).toBe('');
  expect(state.password).toBe('Focus.QA!42');
 } finally {
  await page.clock.resume();
 }
});
