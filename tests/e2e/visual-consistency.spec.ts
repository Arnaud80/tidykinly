import { test as publicTest, expect, type Page } from '@playwright/test';
import { test as connectedTest } from './fixtures.ts';

async function expectFlatButtons(page: Page) {
 // Settings refresh can replace controls asynchronously. Query and inspect one
 // DOM snapshot, then retry transient empty styles without accepting real shadows.
 await expect.poll(() => page.evaluate(() => {
  const elements=[...document.querySelectorAll('button, [role="button"]')];
  if(!elements.length) return [{text:'No controls rendered'}];
  return elements.flatMap(element=>{
   const style=getComputedStyle(element);
   return style.boxShadow!=='none'||style.textShadow!=='none'||style.filter.includes('drop-shadow') ? [{text:element.textContent,shadow:style.boxShadow,textShadow:style.textShadow,filter:style.filter}]:[];
  });
 })).toEqual([]);
}
publicTest('public controls and account dialogs share flat buttons and green focus',async({page})=>{
 await page.goto('/');
 for(const language of ['fr','en']) {
  await expectFlatButtons(page);
  const signup=page.locator('[data-open="signup"]').first();
  await signup.hover();await expectFlatButtons(page);
  await signup.click();
  await expectFlatButtons(page);
  const submit=page.locator('#auth-form button[type=submit]');
  await submit.hover();await expectFlatButtons(page);
  await page.keyboard.press('Tab');
  await submit.focus();
  await expect(submit).toHaveCSS('outline-color','rgb(29, 87, 47)');
  await page.locator('[data-close]').click();
  await page.locator('[data-open="auth"]:not([data-auth-invitation])').first().click();
  await expectFlatButtons(page);
  await page.locator('[data-close]').click();
  if(language==='fr') await page.locator('#language').click();
 }
});
connectedTest('connected controls use the shared flat treatment across every main page',async({page},info)=>{
 for(const language of ['fr','en']) {
  for(const section of ['home','tasks','ranking','history','settings']) {
   await page.locator(`[data-page="${section}"]`).first().click();
   await expectFlatButtons(page);
   if(section==='home'||section==='settings')await page.screenshot({path:`test-results/clean-${section}-${language}-${info.project.name}.png`,fullPage:true});
  }
  if(language==='fr')await page.locator('#language').click();
 }
});
