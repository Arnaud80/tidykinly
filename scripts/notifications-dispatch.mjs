import { existsSync } from 'node:fs';
import { runNotificationDispatch } from '../server/notification-dispatch.mjs';
import { requireLocalSupabase } from './local-target.mjs';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const url = requireLocalSupabase(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);
if (process.env.VITE_APP_ENV !== 'preprod' || !process.env.SUPABASE_SECRET_KEY) {
 throw new Error('Local preproduction credentials are required.');
}
const args = process.argv.slice(2);
const watch = args.includes('--watch');
const nowFlag = args.indexOf('--now');
const now = nowFlag >= 0 ? args[nowFlag + 1] : new Date().toISOString();
if (!now) throw new Error('Pass an ISO timestamp after --now.');
const pollSeconds = Math.min(3600, Math.max(30, Number(process.env.NOTIFICATION_POLL_SECONDS || 60)));
if (!Number.isFinite(pollSeconds)) throw new Error('Invalid NOTIFICATION_POLL_SECONDS.');
const env = { ...process.env, SUPABASE_URL: url, ALLOW_EXTERNAL_NOTIFICATIONS: 'false', VERCEL: '' };
let running = false;
let failures = 0;
async function tick() {
 if (running) return;
 running = true;
 try {
  const summary = await runNotificationDispatch({ env, now: watch ? new Date().toISOString() : now });
  failures = summary.failed + summary.generationErrors;
  console.log(JSON.stringify(summary));
  if (!watch && failures) process.exitCode = 1;
 } catch (error) {
  failures += 1;
  console.error(`Notification dispatch failed: ${error.message}`);
  if (!watch) process.exitCode = 1;
 } finally {
  running = false;
  if (watch) setTimeout(tick, pollSeconds * 1000);
 }
}
void tick();
