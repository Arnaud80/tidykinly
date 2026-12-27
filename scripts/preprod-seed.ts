import { createClient } from '@supabase/supabase-js';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { requireLocalSupabase } from './local-target.mjs';
import { fixtureAccounts, fixturePassword, fixtureState } from './lib/preprod-fixtures.ts';

// Site administrator email for the local stack only. Configure your own
// address in the ignored .env.local (PREPROD_SITE_ADMIN_EMAIL); the fallback
// is a fixture address, never a real personal account.
const siteAdminEmail = (process.env.PREPROD_SITE_ADMIN_EMAIL ?? 'admin@tidykinly.invalid').toLowerCase();

export async function seedPreproduction() {
  if (existsSync('.env.local')) process.loadEnvFile('.env.local');
  requireLocalSupabase(process.env.VITE_SUPABASE_URL);
  requireLocalSupabase(process.env.SUPABASE_URL);
  if (process.env.VITE_APP_ENV !== 'preprod' || !process.env.SUPABASE_SECRET_KEY) throw new Error('Local preproduction credentials are required.');
  if (!fixturePassword) throw new Error('PREPROD_FIXTURE_PASSWORD is required in the ignored .env.local (see .env.example).');
  const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const accounts = new Map<string, string>();
  let siteAdminId = "";
  let page = 1;
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    for (const user of data.users) {
      if (user.email?.toLowerCase() === siteAdminEmail) siteAdminId = user.id;
      if (fixtureAccounts.some(a => a.email === user.email)) {
        if (user.app_metadata.tidykinly_fixture !== true) throw new Error('A fixture email is already used by a non-fixture account. Refusing to change it.');
        accounts.set(user.email!, user.id);
      }
    }
    if (data.users.length < 1000) break;
    page++;
  }
  for (const account of fixtureAccounts) {
    if (accounts.has(account.email)) continue;
    const { data, error } = await admin.auth.admin.createUser({ email: account.email, password: fixturePassword, email_confirm: true, app_metadata: { tidykinly_fixture: true } });
    if (error) throw error;
    accounts.set(account.email, data.user!.id);
  }
  // Use an existing site administrator account without modifying it. Only
  // create the local fixture when that email is completely absent from this
  // local stack.
  if (!siteAdminId) {
    const { data, error } = await admin.auth.admin.createUser({ email: siteAdminEmail, password: fixturePassword, email_confirm: true, app_metadata: { tidykinly_fixture: true } });
    if (error) throw error;
    siteAdminId = data.user!.id;
  }
  const literal = (value: string) => `'${value.replaceAll("'", "''")}'`;
  for (const index of [0, 1]) {
    const state = fixtureState(index);
    const members = state.members.map((member, position) => {
      const account = fixtureAccounts.find(a => a.household === index && a.name === member.name);
      const user = account ? accounts.get(account.email)! : null;
      return `(${literal(member.id)},${literal(state.householdId)},${user ? literal(user) : 'null'},${literal(member.role)},${position === 0})`;
    });
    // Insert-only: repeated runs preserve edits, history and memberships in existing fixtures.
    const sql = `begin;
      select pg_advisory_xact_lock(hashtextextended('tidykinly-preprod-fixtures',0));
      do $seed$ begin
        if not exists(select 1 from private.households where id=${literal(state.householdId)}) then
          if exists(select 1 from private.memberships where user_id in (${fixtureAccounts.filter(a => a.household === index).map(a => literal(accounts.get(a.email)!)).join(',')})) then
            raise exception 'Fixture account already belongs to another household';
          end if;
          insert into private.households(id,state) values(${literal(state.householdId)},${literal(JSON.stringify(state))}::jsonb);
          insert into private.memberships(id,household_id,user_id,role,can_validate) values ${members.join(',')};
        end if;
      end $seed$; commit;`;
    const result = spawnSync('docker', ['exec','-i','supabase_db_tidykinly-local','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'], { input: sql, encoding: 'utf8' });
    if (result.status !== 0) throw new Error('Could not seed the dedicated local database: '+result.stderr);
  }
  const adminId = siteAdminId;
  const grantAdmin = spawnSync('docker', ['exec','-i','supabase_db_tidykinly-local','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'], { input: `insert into private.site_administrators(user_id) values(${literal(adminId)}) on conflict do nothing;`, encoding: 'utf8' });
  if (grantAdmin.status !== 0) throw new Error('Could not configure the local fixture administrator.');
  console.log('Local fixtures ready: two isolated households, three household sign-in accounts plus the singleton site administrator, child profiles, spaces, tasks and varied history. Existing data and existing site administrator accounts are preserved.');
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) seedPreproduction().catch(error => { console.error(error.message); process.exitCode = 1; });
