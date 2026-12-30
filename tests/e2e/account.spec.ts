import {test,expect,signIn} from './fixtures.ts';
import {createClient} from '@supabase/supabase-js';
import {spawnSync} from 'node:child_process';
const sql=(input:string)=>{const r=spawnSync('docker',['exec','-i','supabase_db_tidykinly-local','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],{input,encoding:'utf8'});expect(r.status,r.stderr).toBe(0);};
for(const lang of ['fr','en'])test(`account profile, security and separate administrator mode (${lang})`,async({page,connectedHousehold},info)=>{
 if(lang==='en')await page.locator('#language').click();
 await page.locator('[data-page=account]:visible').first().click();
 const first=page.locator('#account-first-name'),household=page.locator('#account-household-name');
 await first.fill('Alex');await household.fill('Les Érables');const original=await first.elementHandle();
 await page.route('**/rest/v1/rpc/account_profile',r=>r.fulfill({status:503,contentType:'application/json',body:'{"message":"unavailable"}'}));
 await page.locator('#account-profile-form [type=submit]').click();await expect(page.locator('#account-profile-error')).not.toBeEmpty();expect(await original!.evaluate(n=>n.isConnected)).toBe(true);await expect(first).toHaveValue('Alex');
 await page.unroute('**/rest/v1/rpc/account_profile');await page.locator('#account-profile-form [type=submit]').click();await expect(page.locator('.household')).toHaveText('Les Érables');
 await page.reload();await page.locator('[data-page=account]:visible').first().click();await expect(first).toHaveValue('Alex');await expect(household).toHaveValue('Les Érables');
 await page.screenshot({path:`test-results/account-${lang}-${info.project.name}.png`,fullPage:true,animations:'disabled'});
 await page.locator('[data-open=account-email]').click();await page.locator('#account-new-email').fill(`new.${Date.now()}.${info.project.name}@tidykinly.invalid`);
 await page.route('**/auth/v1/user*',route=>route.request().method()==='PUT'?route.fulfill({status:422,contentType:'application/json',body:'{"message":"unavailable"}'}):route.continue());
 await page.locator('#account-security-form [type=submit]').click();await expect(page.locator('#account-security-error')).not.toBeEmpty();await expect(page.locator('#account-new-email')).not.toHaveValue('');
 await page.unroute('**/auth/v1/user*');await page.locator('#account-security-form [type=submit]').click();await expect(page.getByRole('dialog')).not.toBeVisible();await expect(page.locator('main')).toContainText(lang==='fr'?'en attente de confirmation':'awaiting confirmation');
 await page.locator('[data-open=account-password]').click();await page.locator('#account-security-form [type=submit]').click();await expect(page.getByRole('dialog')).not.toBeVisible();await expect(page.locator('#feedback')).toContainText(lang==='fr'?'Lien envoyé':'Link sent');
 const client=createClient(process.env.VITE_SUPABASE_URL!,process.env.VITE_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false}});
 try{
  const login=await client.auth.signInWithPassword({email:connectedHousehold.ownerEmail,password:connectedHousehold.password});expect(login.error).toBeNull();
  sql(`insert into private.site_administrators(user_id) values('${login.data.user!.id}');`);
  await page.reload();await expect(page.locator('[data-admin-toggle]')).toBeVisible();await page.locator('[data-page=settings]').click();await expect(page.locator('[data-edit-template],a[href="/design-system/"]')).toHaveCount(0);
  await page.locator('[data-admin-toggle]').click();await expect(page.locator('[data-edit-template=""]')).toBeVisible();await expect(page.locator('a[href="/design-system/"]')).toBeVisible();await page.locator('[data-page=admin-rooms]').click();await expect(page.locator('[data-edit-room-type=""]')).toBeVisible();
  await page.locator('[data-admin-toggle]').click();await expect(page.locator('[data-edit-template],[data-edit-room-type],a[href="/design-system/"]')).toHaveCount(0);
  if(lang==='en')await page.locator('#language').click();
  await page.locator('#logout').click();await signIn(page,connectedHousehold.adultEmail,connectedHousehold.password);if(lang==='en')await page.locator('#language').click();await page.locator('[data-page=account]:visible').first().click();await expect(household).toHaveAttribute('readonly','');await expect(page.locator('[data-admin-toggle]')).toHaveCount(0);await first.fill('Sam');await page.locator('#account-profile-form [type=submit]').click();await expect(page.locator('#feedback')).toContainText(lang==='fr'?'Informations enregistrées':'Information saved');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }finally{await client.auth.signOut();}
});

test('administrator mode toggle is a red footer link, absent from the headers', async ({page, connectedHousehold}) => {
 const client = createClient(process.env.VITE_SUPABASE_URL!, process.env.VITE_SUPABASE_PUBLISHABLE_KEY!, {auth: {persistSession: false, autoRefreshToken: false}});
 try {
  const login = await client.auth.signInWithPassword({email: connectedHousehold.ownerEmail, password: connectedHousehold.password});
  expect(login.error).toBeNull();
  sql(`insert into private.site_administrators(user_id) values('${login.data.user!.id}');`);
  await page.reload();
  const link = page.locator('footer .footer-admin-link[data-admin-toggle]');
  await expect(link).toBeVisible();
  await expect(link).toHaveText('Passer en mode Administrateur');
  // Removed from both headers.
  await expect(page.locator('.topbar-actions [data-admin-toggle]')).toHaveCount(0);
  await expect(page.locator('.public-header [data-admin-toggle]')).toHaveCount(0);
  // Red link (design-system danger token #984531 = rgb(152, 69, 49)).
  const color = await link.evaluate((el) => getComputedStyle(el).color);
  expect(color).toBe('rgb(152, 69, 49)');
  // Toggles administrator mode both ways, keeping aria-pressed in sync.
  await link.click();
  await expect(link).toHaveText('Revenir au mode utilisateur');
  await expect(link).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('body.admin-mode')).toHaveCount(1);
  await link.click();
  await expect(link).toHaveText('Passer en mode Administrateur');
  await expect(link).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('body.admin-mode')).toHaveCount(0);
 } finally {
  await client.auth.signOut();
 }
});
