import { test, expect } from '@playwright/test';
for (const lang of ['fr', 'en']) {
  test(`OAuth cancellation returns to signup and keeps invitation (${lang})`, { tag: lang === 'en' ? '@en-flow' : [] }, async ({ page }) => {
    await page.addInitScript(language => {
      localStorage.setItem('tidykinly.lang', language);
      localStorage.setItem('tidykinly.invitation', 'a'.repeat(32));
      sessionStorage.setItem('tidykinly.oauth-flow', 'signup');
    }, lang);
    await page.goto('/#error=access_denied&error_description=DO_NOT_DISPLAY');
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: lang === 'fr' ? 'Créer un compte' : 'Create an account', exact: true })).toBeVisible();
    await expect(page.getByText(lang === 'fr' ? 'Connexion interrompue.' : 'Sign-in interrupted.', { exact: false })).toBeVisible();
    expect(page.url()).not.toContain('error');
    await expect(page.locator('body')).not.toContainText('DO_NOT_DISPLAY');
    expect(await page.evaluate(() => localStorage.getItem('tidykinly.invitation'))).toBe('a'.repeat(32));
  });
  test(`Google requests minimal scopes (${lang})`, { tag: lang === 'en' ? '@en-flow' : [] }, async ({ page }) => {
    await page.addInitScript(language => localStorage.setItem('tidykinly.lang', language), lang);
    await page.goto('/');
    await page.getByRole('button', { name: lang === 'fr' ? 'Se connecter' : 'Sign in', exact: true }).click();
    await page.locator('#auth-email').fill('test@example.test');
    await page.locator('#auth-password').fill('Retained.Password1');
    // Reject navigation to emulate an unavailable provider without contacting the provider.
    let authorization: URL | undefined;
    await page.route('**/auth/v1/authorize?**', async route => {
      authorization = new URL(route.request().url());
      await route.abort();
    });
    const origin = new URL(page.url()).origin;
    await page.getByRole('button', { name: 'Google', exact: true }).click();
    await expect.poll(() => authorization?.searchParams.get('provider')).toBe('google');
    expect(authorization!.searchParams.get('scopes')).toBe('openid email profile');
    expect(authorization!.searchParams.get('prompt')).toBe('select_account');
    expect(authorization!.searchParams.get('redirect_to')).toBe(origin);
  });
  for (const flow of ["signin", "signup"]) test(`X uses the OAuth 2.0 provider from ${flow} (${lang})`, { tag: lang === 'en' ? '@en-flow' : [] }, async ({ page }) => {
    await page.addInitScript(language => localStorage.setItem('tidykinly.lang', language), lang);
    await page.goto('/');
    await page.getByRole('button', { name: flow === 'signup' ? (lang === 'fr' ? 'Créer mon compte' : 'Create my account') : (lang === 'fr' ? 'Se connecter' : 'Sign in'), exact: true }).first().click();
    await page.locator('#auth-email').fill('test@example.test');
    await page.locator('#auth-password').fill('Retained.Password1');
    // Reject navigation to emulate an unavailable provider without contacting the provider.
    let authorization: URL | undefined;
    await page.route('**/auth/v1/authorize?**', async route => {
      authorization = new URL(route.request().url());
      await route.abort();
    });
    const origin = new URL(page.url()).origin;
    await page.getByRole('button', { name: 'X', exact: true }).click();
    await expect.poll(() => authorization?.searchParams.get('provider')).toBe('x');
    expect(authorization!.searchParams.has('scopes')).toBe(false);
    expect(authorization!.searchParams.has('prompt')).toBe(false);
    expect(authorization!.searchParams.get('redirect_to')).toBe(origin);
  });
  for (const provider of ['Google', 'X']) test(`${provider} OAuth failure allows retry without replacing password fields (${lang})`, { tag: lang === 'en' ? '@en-flow' : [] }, async ({ page }) => {
    await page.addInitScript(language => localStorage.setItem('tidykinly.lang', language), lang);
    await page.goto('/');
    await page.getByRole('button', { name: lang === 'fr' ? 'Se connecter' : 'Sign in', exact: true }).click();
    await page.locator('#auth-password').fill('Retained.Password1');
    const input = await page.locator('#auth-password').elementHandle();
    await page.evaluate(async () => {
      const form = document.querySelector('#auth-form')!;
      (window as any).__oauthFormRemovals = 0;
      new MutationObserver(records => {
        for (const record of records) for (const removed of record.removedNodes)
          if (removed === form || removed.contains(form)) (window as any).__oauthFormRemovals++;
      }).observe(document.body, { childList: true, subtree: true });
      const modulePath = '/src/api.ts';
      const { supabase } = await import(modulePath);
      supabase.auth.signInWithOAuth = async () => {
        await new Promise(resolve => setTimeout(resolve, 200));
        throw new Error('DO_NOT_DISPLAY');
      };
    });
    await page.getByRole('button', { name: provider, exact: true }).click();
    await expect(page.getByRole('button', { name: provider, exact: true })).toBeDisabled();
    await expect(page.locator('#password-error')).toContainText(lang === 'fr' ? 'Réessayez' : 'Try again');
    await expect(page.getByRole('button', { name: provider, exact: true })).toBeEnabled();
    expect(await input!.evaluate(node => node === document.querySelector('#auth-password') && node.isConnected)).toBe(true);
    expect(await page.evaluate(() => (window as any).__oauthFormRemovals)).toBe(0);
    await expect(page.locator('#auth-password')).toHaveValue('Retained.Password1');
    await expect(page.locator('body')).not.toContainText('DO_NOT_DISPLAY');
  });
}
