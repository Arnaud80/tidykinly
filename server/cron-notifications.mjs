import { timingSafeEqual } from 'node:crypto';
import { runNotificationDispatch } from './notification-dispatch.mjs';

// Constant-time comparison so the cron secret cannot be probed byte by byte.
function safeEqual(a, b) {
 const bufA = Buffer.from(String(a));
 const bufB = Buffer.from(String(b));
 if (bufA.length !== bufB.length) return false;
 return timingSafeEqual(bufA, bufB);
}

function errorText(error) {
 return String(error?.message || error || 'cron_failed').slice(0, 500);
}

/**
 * Handler for the hosted notification scheduler (Vercel Cron, see vercel.json).
 * Vercel Cron calls this route with `Authorization: Bearer <CRON_SECRET>` when
 * CRON_SECRET is set on the project; the route verifies it itself. Fail-closed:
 * outside local development the route refuses to run without CRON_SECRET, and
 * external sending additionally requires the dispatch guards
 * (ALLOW_EXTERNAL_NOTIFICATIONS=true, APP_ORIGIN, RESEND_API_KEY, sender) plus
 * VAPID keys for the push channel.
 *
 * `?dryRun=1` only counts due candidates (read-only RPC): nothing is saved and
 * nothing is sent, so the endpoint can be tested manually in production.
 * When NOTIFICATION_REPORT_TO is set, a real (non-dryRun) run emails its
 * summary to that address through Resend so the owner can watch the scheduler.
 */
export function createCronNotificationsHandler(env = process.env, dependencies = {}) {
 const dispatch = dependencies.dispatch ?? runNotificationDispatch;
 const fetcher = dependencies.fetcher ?? fetch;
 return async (req, res) => {
  const respond = (status, body) => {
   res.statusCode = status;
   res.setHeader('Content-Type', 'application/json');
   res.end(JSON.stringify(body));
  };
  if (req.method !== 'GET') return respond(405, { error: 'method_not_allowed' });
  const production = env.VERCEL_ENV === 'production' || env.NODE_ENV === 'production';
  const secret = env.CRON_SECRET;
  if (production && !secret) return respond(503, { error: 'cron_secret_missing' });
  const header = String(req.headers?.authorization ?? req.headers?.Authorization ?? '');
  if (secret && !safeEqual(header, `Bearer ${secret}`)) return respond(401, { error: 'unauthorized' });
  let dryRun = false;
  try {
   const url = new URL(req.url || '/', 'http://localhost');
   dryRun = url.searchParams.get('dryRun') === '1';
  } catch {
   return respond(400, { error: 'invalid_url' });
  }
  if (!dryRun && production && (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY)) {
   return respond(503, { error: 'push_unavailable' });
  }
  try {
   const summary = await dispatch({ env, now: new Date().toISOString(), dryRun });
   // The execution report is only sent for real external runs: the same
   // ALLOW_EXTERNAL_NOTIFICATIONS flag that authorizes actual delivery gates
   // the report, so local preproduction never sends anything externally.
   if (!dryRun && env.ALLOW_EXTERNAL_NOTIFICATIONS === 'true' && env.NOTIFICATION_REPORT_TO && env.RESEND_API_KEY && (env.NOTIFICATION_FROM || env.INVITATION_FROM)) {
    const lines = Object.entries(summary).map(([k, v]) => `<li><strong>${k}</strong>: ${Array.isArray(v) ? v.length : String(v)}</li>`).join('');
    const response = await fetcher('https://api.resend.com/emails', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Idempotency-Key': `tidykinly/cron-report/${new Date().toISOString().slice(0, 13)}` },
     body: JSON.stringify({
      from: env.NOTIFICATION_FROM || env.INVITATION_FROM,
      to: [env.NOTIFICATION_REPORT_TO],
      subject: `Tidykinly — notification dispatch ${new Date().toISOString().slice(0, 16)}`,
      text: JSON.stringify(summary),
      html: `<html lang="fr"><body><h1>Dispatch des notifications</h1><ul>${lines}</ul></body></html>`,
     }),
     signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) summary.errors.push('report:mail_failed');
   }
   return respond(200, { ok: true, dryRun, summary });
  } catch (error) {
   return respond(500, { ok: false, error: errorText(error) });
  }
 };
}
