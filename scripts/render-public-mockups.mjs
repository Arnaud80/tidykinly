import { chromium } from '@playwright/test';
import { resolve } from 'node:path';

const origin = 'http://127.0.0.1:5173';
const directory = resolve('maquettes/public-home');
const slugs = ['01-maison-ensemble', '02-chaque-geste', '03-premier-pas'];
const browser = await chromium.launch({ headless: true });
try {
  for (const slug of slugs) {
    for (const [device, viewport] of [['desktop', { width: 1440, height: 1050 }], ['mobile', { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
      const failures = [];
      page.on('pageerror', error => failures.push(error.message));
      await page.goto(`${origin}/maquettes/public-home/${slug}.html`, { waitUntil: 'networkidle' });
      await page.locator('h1').waitFor();
      await page.screenshot({ path: resolve(directory, `${slug}-${device}.png`), fullPage: true });
      for (const lang of ['fr', 'en']) {
        if (lang === 'en') await page.locator('#language').click();
        const dimensions = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, viewport: innerWidth }));
        if (dimensions.page > dimensions.viewport) throw new Error(`Horizontal overflow: ${slug}/${device}/${lang}`);
        if (await page.locator('h1').count() !== 1) throw new Error(`Expected one main heading: ${slug}`);
      }
      if (failures.length) throw new Error(failures.join('\n'));
      console.log(`Rendered and checked ${slug}/${device}, FR/EN.`);
      await page.close();
    }
  }
  const gallery = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  await gallery.goto(`${origin}/maquettes/public-home/index.html`, { waitUntil: 'networkidle' });
  await gallery.screenshot({ path: resolve(directory, 'comparison.png'), fullPage: true });
} finally { await browser.close(); }
