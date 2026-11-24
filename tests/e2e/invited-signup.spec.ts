import { test, expect } from './fixtures.ts';
import { createClient } from '@supabase/supabase-js';
import { requireLocalSupabase } from '../../scripts/local-target.mjs';
import { randomBytes } from 'node:crypto';
for (const language of ['fr','en']) test(`invitation signup confirms unchanged email only and protects existing accounts (${language})`,async({page,browser,request,connectedHousehold},info)=>{
 const url=requireLocalSupabase(process.env.VITE_SUPABASE_URL);
 const options={auth:{persistSession:false,autoRefreshToken:false}};
 const admin=createClient(url,process.env.SUPABASE_SECRET_KEY!,options);
 const owner=createClient(url,process.env.VITE_SUPABASE_PUBLISHABLE_KEY!,options);
 expect((await owner.auth.signInWithPassword({email:connectedHousehold.ownerEmail,password:connectedHousehold.password})).error).toBeNull();
 const suffix=randomBytes(8).toString('hex'), email=`invited.${suffix}@tidykinly.invalid`, changed=`changed.${suffix}@tidykinly.invalid`;
 const password='Local.Invited!123456';
 const ownerId=(await owner.auth.getUser()).data.user!.id;
 const invite=await admin.rpc('household_invitation_issue',{owner_id:ownerId,address:email});expect(invite.error).toBeNull();
 const context=await browser.newContext();const guest=await context.newPage();
 const created:string[]=[];
 try {
  await guest.addInitScript(l=>localStorage.setItem('tidykinly.lang',l),language);
  await guest.goto(`http://127.0.0.1:4173/#invite=${invite.data.token}`);
  await expect(guest.getByRole('dialog').getByRole('link')).toHaveCount(0);
  await expect(guest.getByRole('dialog')).not.toContainText(language==='fr'?'Utilisez l’adresse e-mail invitée.':'Use the invited email address.');
  await guest.screenshot({path:`test-results/invitation-choice-${language}-${info.project.name}.png`,fullPage:true});
  await guest.getByRole('dialog').getByRole('button',{name:language==='fr'?'Créer un compte':'Create an account',exact:true}).click();
  await expect(guest.locator('#auth-email')).toHaveValue(email);
  await guest.screenshot({path:`test-results/invited-signup-${language}-${info.project.name}.png`,fullPage:true});
  await expect(guest.getByRole('dialog')).not.toContainText(language==='fr'?'Utilisez l’adresse e-mail invitée.':'Use the invited email address.');
  // Opening the link again starts its own flow instead of retaining another address.
  await guest.locator('#auth-email').fill(changed);
  await guest.goto(`http://127.0.0.1:4173/#invite=${invite.data.token}`);
  await expect(guest.getByRole('dialog').getByRole('link')).toHaveCount(0);
  await expect(guest.getByRole('dialog')).not.toContainText(language==='fr'?'Utilisez l’adresse e-mail invitée.':'Use the invited email address.');
  await guest.getByRole('dialog').getByRole('button',{name:language==='fr'?'Créer un compte':'Create an account',exact:true}).click();
  await expect(guest.locator('#auth-email')).toHaveValue(email);
  await expect(guest.getByRole('dialog')).not.toContainText(language==='fr'?'Utilisez l’adresse e-mail invitée.':'Use the invited email address.');
  // Editing the address must always use ordinary, unconfirmed signup.
  await guest.locator('#auth-email').fill(changed);
  await guest.locator('#auth-password').fill(password);
  await guest.locator('#auth-password-confirmation').fill(password);
  const normal=guest.waitForRequest(r=>r.url().includes('/auth/v1/signup'));
  await guest.locator('#auth-form button[type=submit]').click();await normal;
  await expect(guest.locator('.notice')).toContainText(language==='fr'?'confirmer':'confirm');
  let users=await admin.auth.admin.listUsers();let user=users.data.users.find(u=>u.email===changed)!;created.push(user.id);
  expect(user.email_confirmed_at).toBeFalsy();
  // Reload the original email link; its recipient is prefilled again.
  await guest.goto(`http://127.0.0.1:4173/#invite=${invite.data.token}`);
  await expect(guest.getByRole('dialog').getByRole('link')).toHaveCount(0);
  await expect(guest.getByRole('dialog')).not.toContainText(language==='fr'?'Utilisez l’adresse e-mail invitée.':'Use the invited email address.');
  await guest.getByRole('dialog').getByRole('button',{name:language==='fr'?'Créer un compte':'Create an account',exact:true}).click();
  await expect(guest.locator('#auth-email')).toHaveValue(email);
  await expect(guest.getByRole('dialog')).not.toContainText(language==='fr'?'Utilisez l’adresse e-mail invitée.':'Use the invited email address.');
  await guest.locator('#auth-password').fill(password);
  await guest.locator('#auth-password-confirmation').fill(password);
  await guest.locator('#auth-form button[type=submit]').click();
  await expect(guest.locator('#join-form')).toBeVisible();
  await expect(guest.locator('.household')).toHaveCount(0);
  users=await admin.auth.admin.listUsers();user=users.data.users.find(u=>u.email===email)!;created.push(user.id);
  expect(user.email_confirmed_at).toBeTruthy();
  // A duplicate signup cannot alter the existing account's password or confirmation.
  const duplicate=await request.post('/api/invitation-signup',{data:{token:invite.data.token,email,password:'A.Different.Password!123',language}});
  expect(duplicate.status()).toBe(409);
  const client=createClient(url,process.env.VITE_SUPABASE_PUBLISHABLE_KEY!,options);
  expect((await client.auth.signInWithPassword({email,password})).error).toBeNull();await client.auth.signOut();
  const mismatch=await request.post('/api/invitation-signup',{data:{token:invite.data.token,email:changed,password,language}});
  expect(mismatch.status()).toBe(403);
  const invalid=await request.post('/api/invitation-signup',{data:{token:'f'.repeat(32),email,password,language}});
  expect(invalid.status()).toBe(403);
 } finally {
  await context.close();await owner.auth.signOut();
  for(const id of created) expect((await admin.auth.admin.deleteUser(id)).error).toBeNull();
 }
});

test('illustrated themes match settings, dashboard room positions and permissions',async({page,connectedHousehold},info)=>{
 for(const language of ['fr','en']) {
  if(language==='en') await page.getByRole('button',{name:'Switch to English'}).click();
  for(const theme of ['warm','modern','modest']) {
   await page.getByRole('button',{name:language==='fr'?'Paramètres':'Settings',exact:true}).click();
   await expect(page.locator('.theme-choice img')).toHaveCount(3);
   const headings=await page.locator('.settings-card > h2').allTextContents();
   const themeHeading=language==='fr'?'Choisissez le thème d’illustration de votre foyer':'Choose your household illustration theme';
   expect(headings[headings.indexOf(themeHeading)+1]).toBe(language==='fr'?'Une maison à votre image':'A home that looks like yours');
   await page.locator(`[data-theme=${theme}]`).click();
   await expect(page.locator(`[data-theme=${theme}]`)).toHaveAttribute('aria-pressed','true');
   await expect.poll(()=>page.locator('.theme-choice img').evaluateAll(es=>es.every(e=>(e as HTMLImageElement).naturalWidth>0))).toBe(true);
   if(theme==='modest') await page.screenshot({path:`test-results/settings-themes-${language}-${info.project.name}.png`,fullPage:true});
   await page.getByRole('button',{name:language==='fr'?'Maison':'Home',exact:true}).click();
   await expect(page.locator('.house-art img')).toHaveAttribute('src',theme==='warm'?'/house.png':`/houses/${theme}.png`);
   await expect.poll(()=>page.locator('.house-art img').evaluate((e:HTMLImageElement)=>e.naturalWidth)).toBeGreaterThan(0);
   if(theme==='modest') {
    const positions=await page.locator('.room-chip').evaluateAll(es=>Object.fromEntries(es.map(e=>[(e as HTMLElement).dataset.room,getComputedStyle(e).gridArea])));
    expect(positions.bedroom).toBe('1 / 1');expect(positions.kitchen).toBe('2 / 2');
    await page.screenshot({path:`test-results/home-contemporary-${language}-${info.project.name}.png`,fullPage:true});
   }
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }
});
