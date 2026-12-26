import { test, expect } from './fixtures.ts';
import { createClient } from '@supabase/supabase-js';
import { requireLocalSupabase } from '../../scripts/local-target.mjs';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';

// The invitation join RPC raises email_unconfirmed when the authenticated
// account's address is not confirmed (supabase/invitations.sql). The dialog
// must explain the confirmation step in FR/EN, keep the invitation token and
// the entered name, and let the member retry once the address is confirmed.
const copy = {
  fr: {
    signIn: 'Se connecter',
    email: 'Adresse e-mail',
    password: 'Mot de passe',
    unconfirmed:
      'Votre adresse e-mail n’est pas confirmée. Ouvrez le lien de confirmation envoyé par e-mail, puis réessayez : l’invitation et votre saisie sont conservées.',
  },
  en: {
    signIn: 'Sign in',
    email: 'Email address',
    password: 'Password',
    unconfirmed:
      'Your email address is not confirmed. Open the confirmation link sent by email, then try again: the invitation and your entry are kept.',
  },
} as const;

function sql(input: string) {
  const result = spawnSync(
    'docker',
    ['exec', '-i', 'supabase_db_tidykinly-local', 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1'],
    { input, encoding: 'utf8' },
  );
  expect(result.status, result.stderr).toBe(0);
}

for (const language of ['fr', 'en'] as const) {
  const c = copy[language];
  const tag = language === 'en' ? { tag: '@en-flow' } : {};

  test(`signed-in account with an unconfirmed email is told to confirm it and can retry the invitation (${language})`, tag, async ({ browser, connectedHousehold }, info) => {
    test.setTimeout(90000);
    const url = requireLocalSupabase(process.env.VITE_SUPABASE_URL);
    const options = { auth: { persistSession: false, autoRefreshToken: false } };
    const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
    const owner = createClient(url, process.env.VITE_SUPABASE_PUBLISHABLE_KEY!, options);
    expect((await owner.auth.signInWithPassword({ email: connectedHousehold.ownerEmail, password: connectedHousehold.password })).error).toBeNull();
    const ownerId = (await owner.auth.getUser()).data.user!.id;
    const suffix = randomBytes(8).toString('hex');
    const email = `unconfirmed.${suffix}@tidykinly.invalid`;
    const password = 'Local.Unconfirmed!123456';
    const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    expect(created.error).toBeNull();
    const userId = created.data.user!.id;
    const invite = await admin.rpc('household_invitation_issue', { owner_id: ownerId, address: email });
    expect(invite.error).toBeNull();
    const token = invite.data.token as string;
    const context = await browser.newContext();
    const guest = await context.newPage();
    try {
      await guest.addInitScript((l) => localStorage.setItem('tidykinly.lang', l), language);
      // Sign in through the real UI while the address is still confirmed.
      await guest.goto('/');
      await guest.getByRole('button', { name: c.signIn, exact: true }).click();
      await guest.locator('#auth-form').getByLabel(c.email).fill(email);
      await guest.locator('#auth-form').getByLabel(c.password, { exact: true }).fill(password);
      await guest.locator('#auth-form').getByRole('button', { name: c.signIn, exact: true }).click();
      await expect(guest.locator('#setup-form')).toBeVisible();
      // Hosted condition: a live session whose account address is unconfirmed.
      sql(`update auth.users set email_confirmed_at=null where id='${userId}';`);
      await guest.goto(`/#invite=${token}`);
      await expect(guest.locator('#join-form')).toBeVisible();
      await guest.locator('#invitation-name').fill('Unconfirmed Member');
      const rpcResponse = guest.waitForResponse(
        (r) => r.url().includes('/rest/v1/rpc/household_invitation') && r.request().method() === 'POST',
      );
      await guest.locator('#join-form button[type=submit]').click();
      const response = await rpcResponse;
      expect(response.status()).toBe(400);
      expect(await response.text()).toContain('email_unconfirmed');
      // The dialog explains the confirmation step instead of blaming the invitation.
      await expect(guest.locator('#join-error')).toHaveText(c.unconfirmed);
      // The invitation token, the entered name and the dialog survive the failure.
      await expect(guest.locator('#invitation-name')).toHaveValue('Unconfirmed Member');
      expect(await guest.evaluate(() => localStorage.getItem('tidykinly.invitation'))).toBe(token);
      await expect(guest.getByRole('dialog')).toBeVisible();
      await expect(guest.locator('#join-form button[type=submit]')).toBeEnabled();
      expect(await guest.getByRole('dialog').evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
      await guest.getByRole('dialog').screenshot({ path: `test-results/invitation-unconfirmed-${language}-${info.project.name}.png`, animations: 'disabled' });
      // The token also survives a reload while the address is still unconfirmed.
      // The entered name is in-memory only, so it is filled again after reload.
      await guest.reload();
      await expect(guest.locator('#join-form')).toBeVisible();
      expect(await guest.evaluate(() => localStorage.getItem('tidykinly.invitation'))).toBe(token);
      await guest.locator('#invitation-name').fill('Unconfirmed Member');
      // Once the address is confirmed (the member clicked the email link), retry joins.
      expect((await admin.auth.admin.updateUserById(userId, { email_confirm: true })).error).toBeNull();
      await guest.locator('#join-form button[type=submit]').click();
      await expect(guest.locator('.household')).toBeVisible();
      await expect(guest.locator('#join-form')).toHaveCount(0);
      expect(await guest.evaluate(() => localStorage.getItem('tidykinly.invitation'))).toBeNull();
    } finally {
      sql(`delete from private.memberships where user_id='${userId}'; delete from private.household_invites where email='${email}';`);
      try {
        await owner.auth.signOut();
        expect((await admin.auth.admin.deleteUser(userId)).error).toBeNull();
      } finally {
        await context.close();
      }
    }
  });

  test(`invited sign-in maps an email_unconfirmed join failure without losing name or token (${language})`, tag, async ({ browser, connectedHousehold }, info) => {
    test.setTimeout(90000);
    const url = requireLocalSupabase(process.env.VITE_SUPABASE_URL);
    const options = { auth: { persistSession: false, autoRefreshToken: false } };
    const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
    const owner = createClient(url, process.env.VITE_SUPABASE_PUBLISHABLE_KEY!, options);
    expect((await owner.auth.signInWithPassword({ email: connectedHousehold.ownerEmail, password: connectedHousehold.password })).error).toBeNull();
    const ownerId = (await owner.auth.getUser()).data.user!.id;
    const suffix = randomBytes(8).toString('hex');
    const email = `unconfirmed.signin.${suffix}@tidykinly.invalid`;
    const password = 'Local.Unconfirmed!123456';
    const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    expect(created.error).toBeNull();
    const userId = created.data.user!.id;
    const invite = await admin.rpc('household_invitation_issue', { owner_id: ownerId, address: email });
    expect(invite.error).toBeNull();
    const token = invite.data.token as string;
    const context = await browser.newContext();
    const guest = await context.newPage();
    try {
      await guest.addInitScript((l) => localStorage.setItem('tidykinly.lang', l), language);
      await guest.goto(`/#invite=${token}`);
      await guest.getByRole('dialog').getByRole('button', { name: c.signIn, exact: true }).click();
      await expect(guest.locator('#auth-email')).toHaveValue(email);
      await guest.locator('#auth-name').fill('Invited Member');
      await guest.locator('#auth-password').fill(password);
      // Simulate the server raising email_unconfirmed for the join that follows
      // the successful sign-in; preflight OPTIONS keeps reaching the real stack.
      await guest.route('**/rest/v1/rpc/household_invitation', async (route) => {
        if (route.request().method() === 'OPTIONS') return route.continue();
        await route.fulfill({
          status: 400,
          headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' },
          body: JSON.stringify({ code: 'P0001', details: null, hint: null, message: 'email_unconfirmed' }),
        });
      });
      await guest.locator('#auth-form button[type=submit]').click();
      // The concise join dialog reopens with the specific explanation.
      await expect(guest.locator('#join-form')).toBeVisible();
      await expect(guest.locator('#join-error')).toHaveText(c.unconfirmed);
      await expect(guest.locator('#invitation-name')).toHaveValue('Invited Member');
      expect(await guest.evaluate(() => localStorage.getItem('tidykinly.invitation'))).toBe(token);
      await expect(guest.locator('#join-form button[type=submit]')).toBeEnabled();
      expect(await guest.getByRole('dialog').evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
      await guest.getByRole('dialog').screenshot({ path: `test-results/invitation-unconfirmed-signin-${language}-${info.project.name}.png`, animations: 'disabled' });
      // Retry without the simulated failure: the confirmed account joins.
      await guest.unroute('**/rest/v1/rpc/household_invitation');
      await guest.locator('#join-form button[type=submit]').click();
      await expect(guest.locator('.household')).toBeVisible();
      await expect(guest.locator('#join-form')).toHaveCount(0);
    } finally {
      sql(`delete from private.memberships where user_id='${userId}'; delete from private.household_invites where email='${email}';`);
      try {
        await owner.auth.signOut();
        expect((await admin.auth.admin.deleteUser(userId)).error).toBeNull();
      } finally {
        await context.close();
      }
    }
  });
}
