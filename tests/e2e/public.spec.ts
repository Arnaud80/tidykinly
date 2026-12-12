import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
const version=JSON.parse(readFileSync(new URL('../../package.json',import.meta.url),'utf8')).version;
test('public screens expose no household data and legal pages are public and localized', async ({page}, info)=>{
 await page.addInitScript(()=>localStorage.setItem('tidykinly.demo.v1',JSON.stringify({name:'PRIVATE SENTINEL',members:[{name:'SECRET MEMBER'}]})));
 await page.goto('/#tasks');
 await expect(page.getByRole('heading',{name:'Une maison entretenue ensemble, des efforts reconnus pour chacun.'})).toBeVisible();
 await expect(page.locator('body')).not.toContainText('PRIVATE SENTINEL');
 await expect(page.locator('.household,.companion-card,.task-card,.leaderboard,.demo-banner,[data-open=declare]')).toHaveCount(0);
 expect(await page.evaluate(()=>localStorage.getItem('tidykinly.demo.v1'))).toBeNull();
 await expect(page.locator('footer .preprod')).toBeVisible();
 await expect(page.locator('footer span', {hasText:`v${version}`})).toBeVisible();
 await page.getByRole('button',{name:'J’ai une invitation',exact:true}).first().click();
 await expect(page.getByRole('dialog')).toContainText('Vous avez reçu une invitation');
 await expect(page.getByRole('dialog')).not.toContainText('Utilisez l’adresse e-mail invitée.');
 await expect(page.getByRole('dialog').getByRole('link')).toHaveCount(0);
 await page.getByRole('dialog').getByRole('button',{name:'Créer un compte',exact:true}).click();
 const opened=page.waitForEvent('popup');
 await page.getByRole('dialog').getByRole('link',{name:'Confidentialité et données personnelles'}).click();
 const privacy=await opened;
 await expect(privacy.getByRole('heading',{name:'Confidentialité et données personnelles',exact:true})).toBeVisible();
 await privacy.close();
 await expect(page.getByRole('dialog')).toBeVisible();
 await page.locator('[data-close]').click();
 await page.locator('footer a[href="#home"]').click();
 await page.screenshot({path: `test-results/public-${info.project.name}.png`, fullPage: true});
 for(const [route,title] of [['legal','Mentions légales'],['privacy','Confidentialité et données personnelles'],['cookies','Cookies et stockage local'],['terms','Conditions d’utilisation']]) {
  await page.locator(`footer a[href="#${route}"]`).click();
  await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
  if (route === 'legal') {
   await expect(page.locator('.legal-page')).toContainText('Arnaud DUHAMEL EI');
   await expect(page.locator('.legal-page')).toContainText('Dudu Corp');
   await expect(page.locator('.legal-page').getByRole('link',{name:'+33 6 03 95 08 42',exact:true})).toHaveAttribute('href','tel:+33603950842');
   await expect(page.locator('.legal-page').getByRole('link',{name:'duducorp@duhamel.biz',exact:true})).toHaveAttribute('href','mailto:duducorp@duhamel.biz');
   await expect(page.locator('.legal-page')).toContainText('491 298 154');
   await expect(page.locator('.legal-page')).toContainText('TVA non applicable, art. 293 B du CGI');
  }
  if (route === 'privacy') {
   await expect(page.locator('.legal-page')).toContainText('duducorp@duhamel.biz');
   await expect(page.locator('.legal-page')).toContainText('9 rue Léon Stien, 59170 Croix, France');
   await expect(page.locator('.legal-page')).not.toContainText('contact ci-dessous, en cours de confirmation');
  }
  await page.reload();
  await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
 }
 await page.getByRole('button',{name:'Switch to English'}).click();
 await expect(page.getByRole('heading',{name:'Terms of use',exact:true})).toBeVisible();
 await page.locator('footer a[href="#privacy"]').click();
 await expect(page.getByRole('heading',{name:'Privacy and personal data',exact:true})).toBeVisible();
 await expect(page.locator('.legal-page')).toContainText('duducorp@duhamel.biz');
 await page.locator('footer a[href="#legal"]').click();
 await expect(page.locator('.legal-page')).toContainText('Sole proprietor');
 await expect(page.locator('.legal-page')).toContainText('VAT not applicable');
 await expect(page.locator('.legal-page')).toContainText('No share capital');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
