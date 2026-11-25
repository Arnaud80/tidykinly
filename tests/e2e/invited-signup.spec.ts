import { test, expect } from './fixtures.ts';
import { createClient } from '@supabase/supabase-js';
import { requireLocalSupabase } from '../../scripts/local-target.mjs';
import { randomBytes } from 'node:crypto';
for (const language of ['fr','en']) test(`invitation signup confirms unchanged email only and protects existing accounts (${language})`,async({page,browser,request,connectedHousehold},info)=>{
 test.setTimeout(90000);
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
  await guest.getByRole('dialog').screenshot({path:`test-results/invitation-choice-${language}-${info.project.name}.png`,animations:'disabled'});
  await guest.getByRole('dialog').getByRole('button',{name:language==='fr'?'Créer un compte':'Create an account',exact:true}).click();
  await expect(guest.locator('#auth-email')).toHaveValue(email);
  expect(await guest.getByRole('dialog').evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await guest.getByRole('dialog').screenshot({path:`test-results/invited-signup-${language}-${info.project.name}.png`,animations:'disabled'});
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
  await guest.locator('#auth-name').fill('Invited member');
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
  await guest.locator('#auth-name').fill('Invited member');
  await guest.locator('#auth-password').fill(password);
  await guest.locator('#auth-password-confirmation').fill(password);
  await guest.locator('#auth-form button[type=submit]').click();
  await expect(guest.locator('.household')).toBeVisible();
  await expect(guest.locator('#setup-form,#join-form')).toHaveCount(0);
  await expect(guest.getByRole('button',{name:language==='fr'?'Se déconnecter':'Sign out',exact:true})).toBeVisible();
  users=await admin.auth.admin.listUsers();user=users.data.users.find(u=>u.email===email)!;created.push(user.id);
  expect(user.email_confirmed_at).toBeTruthy();
  // A duplicate signup cannot alter the existing account's password or confirmation.
  const duplicate=await request.post('/api/invitation-signup',{data:{token:invite.data.token,email,password:'A.Different.Password!123',language}});
  expect(duplicate.status()).toBe(403);
  const fresh=await admin.rpc('household_invitation_issue',{owner_id:ownerId,address:email});
  const existing=await request.post('/api/invitation-signup',{data:{token:fresh.data.token,email,password:'A.Different.Password!123',language}});
  expect(existing.status()).toBe(409);
  const client=createClient(url,process.env.VITE_SUPABASE_PUBLISHABLE_KEY!,options);
  expect((await client.auth.signInWithPassword({email,password})).error).toBeNull();await client.auth.signOut();
  const mismatch=await request.post('/api/invitation-signup',{data:{token:invite.data.token,email:changed,password,language}});
  expect(mismatch.status()).toBe(403);
  const invalid=await request.post('/api/invitation-signup',{data:{token:'f'.repeat(32),email,password,language}});
  expect(invalid.status()).toBe(403);
 } finally {
  // New signup joins the fixture household. Remove its disposable membership first.
  if(created.length) {
   const {spawnSync}=await import('node:child_process');
   const cleanup=spawnSync('docker',['exec','-i','supabase_db_tidykinly-local','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],{encoding:'utf8',input:`delete from private.memberships where user_id in (${created.map(id=>`'${id}'`).join(',')});`});
   expect(cleanup.status).toBe(0);
  }
  // Clean up disposable Auth data even if Chromium takes longer to close in CI.
  try {
    await owner.auth.signOut();
    for(const id of created) expect((await admin.auth.admin.deleteUser(id)).error).toBeNull();
  } finally { await context.close(); }
 }
});

test('illustrated themes match settings, dynamic room access and permissions',async({page,connectedHousehold},info)=>{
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
   if(theme==='modest') await page.screenshot({path:`test-results/settings-themes-${language}-${info.project.name}.png`,fullPage:true,animations:'disabled'});
   await page.getByRole('button',{name:language==='fr'?'Maison':'Home',exact:true}).click();
   await expect(page.locator('.house-art img')).toHaveAttribute('src',theme==='warm'?'/house.png':`/houses/${theme}.png`);
   await expect.poll(()=>page.locator('.house-art img').evaluate((e:HTMLImageElement)=>e.naturalWidth)).toBeGreaterThan(0);
   if(theme==='modest') {
    const rooms=await page.locator('.room-chip').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right};}));
    const art=await page.locator('.house-art').boundingBox();
    expect(rooms).toHaveLength(5);
    for(const room of rooms) expect(room.top).toBeGreaterThanOrEqual(art!.y+art!.height);
    for(let i=0;i<rooms.length;i++)for(let j=i+1;j<rooms.length;j++) expect(rooms[i].right<=rooms[j].left || rooms[j].right<=rooms[i].left || rooms[i].bottom<=rooms[j].top || rooms[j].bottom<=rooms[i].top).toBe(true);
    await page.screenshot({path:`test-results/home-contemporary-${language}-${info.project.name}.png`,fullPage:true,animations:'disabled'});
   }
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }
});

for(const language of ['fr','en']) test(`existing invited account joins directly or through the concise signed-in confirmation (${language})`,async({browser,connectedHousehold},info)=>{
 test.setTimeout(90000);
 const url=requireLocalSupabase(process.env.VITE_SUPABASE_URL), options={auth:{persistSession:false,autoRefreshToken:false}};
 const admin=createClient(url,process.env.SUPABASE_SECRET_KEY!,options);
 const owner=createClient(url,process.env.VITE_SUPABASE_PUBLISHABLE_KEY!,options);
 await owner.auth.signInWithPassword({email:connectedHousehold.ownerEmail,password:connectedHousehold.password});
 const ownerId=(await owner.auth.getUser()).data.user!.id;
 for(const signedIn of [false,true]) {
  const email=`existing.${randomBytes(8).toString('hex')}@tidykinly.invalid`, password='Local.Existing!123456';
  const result=await admin.auth.admin.createUser({email,password,email_confirm:true});expect(result.error).toBeNull();
  const context=await browser.newContext(), guest=await context.newPage();
  try {
   await guest.addInitScript(l=>localStorage.setItem('tidykinly.lang',l),language);
   const issued=await admin.rpc('household_invitation_issue',{owner_id:ownerId,address:email});expect(issued.error).toBeNull();
   if(signedIn) {
    await guest.goto('http://127.0.0.1:4173/');
    await guest.getByRole('button',{name:language==='fr'?'Se connecter':'Sign in',exact:true}).click();
    await guest.locator('#auth-email').fill(email);await guest.locator('#auth-password').fill(password);
    await guest.locator('#auth-form button[type=submit]').click();
    await expect(guest.locator('#setup-form')).toBeVisible();
   }
   await guest.goto(`http://127.0.0.1:4173/#invite=${issued.data.token}`);
   if(signedIn) {
    await expect(guest.locator('#join-form')).toBeVisible();
    await expect(guest.locator('#setup-form,input[name=token]')).toHaveCount(0);
    await expect(guest.getByRole('dialog')).not.toContainText(language==='fr'?'Créez un foyer':'Create a household');
    await guest.locator('#invitation-name').fill('Returning member');
    await expect(guest.locator('#join-form button[type=submit]')).toBeEnabled();
    await guest.locator('#join-form button[type=submit]').hover();
    await expect(guest.locator('#join-form button[type=submit]')).toHaveCSS('background-color','rgb(33, 95, 53)');
    await guest.mouse.move(0,0);
    await expect(guest.locator('#join-form button[type=submit]')).toHaveCSS('background-image',/linear-gradient/);
    expect(await guest.getByRole('dialog').evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
    await guest.getByRole('dialog').screenshot({path:`test-results/invitation-confirm-${language}-${info.project.name}.png`,animations:'disabled'});
    await guest.locator('#join-form button[type=submit]').click();
   } else {
    await guest.getByRole('dialog').getByRole('button',{name:language==='fr'?'Se connecter':'Sign in',exact:true}).click();
    await expect(guest.locator('#auth-email')).toHaveValue(email);
    await guest.locator('#auth-name').fill('Returning member');await guest.locator('#auth-password').fill(password);
    await expect(guest.locator('#auth-form button[type=submit]')).toHaveText(language==='fr'?'Se connecter et rejoindre le foyer':'Sign in and join the household');
    await guest.locator('#auth-form button[type=submit]').click();
   }
   await expect(guest.locator('.household')).toBeVisible();
   await expect(guest.locator('#setup-form,#join-form')).toHaveCount(0);
   await guest.reload();await expect(guest.locator('.household')).toBeVisible();
  } finally {
   await context.close();
   const {spawnSync}=await import('node:child_process');
   const clean=spawnSync('docker',['exec','-i','supabase_db_tidykinly-local','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],{encoding:'utf8',input:`delete from private.memberships where user_id='${result.data.user!.id}';`});expect(clean.status).toBe(0);
   expect((await admin.auth.admin.deleteUser(result.data.user!.id)).error).toBeNull();
  }
 }
 await owner.auth.signOut();
});
