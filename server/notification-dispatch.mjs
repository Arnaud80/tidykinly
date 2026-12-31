import { createClient } from '@supabase/supabase-js';
import { buildGenerationItems } from '../src/notification-domain.ts';
import { recapEmail } from './email-templates.mjs';
import { pushMessage } from './push-messages.mjs';

const LOCAL_SUPABASE = /^http:\/\/(127\.0\.0\.1|localhost):55321\/?$/;
const LOCAL_MAILPIT = /^http:\/\/(127\.0\.0\.1|localhost):55324\/?$/;
const DEFAULT_BATCHES = 5;

function errorText(error) {
 return String(error?.message || error || 'mail_failed').slice(0, 500);
}
function localMailpitUrl(env) {
 const value = env.MAILPIT_URL || 'http://127.0.0.1:55324/api/v1/send';
 const url = new URL(value);
 if (url.username || url.password || !LOCAL_MAILPIT.test(`${url.origin}/`) || !['/api/v1/send', '/api/v1/send/'].includes(url.pathname)) throw new Error('invalid_local_mailpit');
 return url.href;
}
function mailpitFrom(env) {
 return { Email: env.MAILPIT_FROM_EMAIL || 'hello@tidykinly.local', Name: env.MAILPIT_FROM_NAME || 'Tidykinly' };
}
async function sendMessage({ env, local, fetcher, delivery, message }) {
 const idempotencyKey = delivery.idempotency_key || `tidykinly/${delivery.membership_id}/${delivery.kind}/${delivery.period_key}`;
 const recipient = delivery.recipient_email;
 if (!recipient) throw new Error('missing_recipient');
 if (local) {
  const response = await fetcher(localMailpitUrl(env), {
   method: 'POST',
   headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
   body: JSON.stringify({ From: mailpitFrom(env), To: [{ Email: recipient }], Subject: message.subject, Text: message.text, HTML: message.html }),
   signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('mail_failed');
  return;
 }
 const from = env.NOTIFICATION_FROM || env.INVITATION_FROM;
 if (!env.RESEND_API_KEY || !from) throw new Error('mail_unavailable');
 const response = await fetcher('https://api.resend.com/emails', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Idempotency-Key': idempotencyKey },
  body: JSON.stringify({ from, to: [recipient], subject: message.subject, text: message.text, html: message.html }),
  signal: AbortSignal.timeout(10000),
 });
 if (!response.ok) throw new Error('mail_failed');
}

// web-push is loaded lazily so environments without push configuration never
// pay for it, and unit tests can inject a fake sender.
let webpushModule = null;
async function loadWebpush() {
 if (!webpushModule) webpushModule = (await import('web-push')).default;
 return webpushModule;
}
function vapidConfig(env, local) {
 const publicKey = env.VAPID_PUBLIC_KEY;
 const privateKey = env.VAPID_PRIVATE_KEY;
 const subject = env.VAPID_SUBJECT || (local ? 'mailto:hello@tidykinly.local' : '');
 if (!publicKey || !privateKey || !subject) return null;
 return { publicKey, privateKey, subject };
}

/**
 * Generate durable snapshots and dispatch claimed email and push deliveries.
 * External delivery is opt-in through ALLOW_EXTERNAL_NOTIFICATIONS=true; the
 * local preproduction command never sets it and only targets loopback Mailpit.
 * Push mirrors the in-app channel: deliveries are generated with the app
 * notification they reference and sent to the user's subscribed browsers.
 * With dryRun, only due candidates are counted: nothing is saved or sent.
 */
export async function runNotificationDispatch({
 env = process.env,
 client: suppliedClient,
 fetcher = fetch,
 now = new Date().toISOString(),
 origin: suppliedOrigin,
 renderEmail = recapEmail,
 generateItems = buildGenerationItems,
 sendPush: suppliedSendPush,
 maxGenerationBatches = DEFAULT_BATCHES,
 maxDeliveryBatches = DEFAULT_BATCHES,
 dryRun = false,
} = {}) {
 const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
 const key = env.SUPABASE_SECRET_KEY;
 if (!url || !key) throw new Error('notifications_unavailable');
 const local = env.VITE_APP_ENV === 'preprod' && !env.VERCEL && LOCAL_SUPABASE.test(url);
 const timestamp = new Date(now);
 if (!Number.isFinite(timestamp.getTime())) throw new Error('invalid_dispatch_time');
 const pNow = timestamp.toISOString();
 const summary = { candidates: 0, notifications: 0, deliveries: 0, pushDeliveries: 0, claimed: 0, sent: 0, failed: 0, pushClaimed: 0, pushSent: 0, pushFailed: 0, pushSimulated: 0, generationErrors: 0, errors: [] };
 const client = suppliedClient || createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
 const rpc = async (name, args) => {
  const { data, error } = await client.rpc(name, args);
  if (error) throw error;
  return data;
 };
 if (dryRun) {
  const candidates = await rpc('worker_due_candidates', { p_now: pNow }) || [];
  if (!Array.isArray(candidates)) throw new Error('invalid_candidates');
  summary.candidates = candidates.length;
  return { ...summary, dryRun: true };
 }
 if (!local && env.ALLOW_EXTERNAL_NOTIFICATIONS !== 'true') throw new Error('external_notifications_not_authorized');
 if (!local && (!env.APP_ORIGIN || !env.RESEND_API_KEY || !(env.NOTIFICATION_FROM || env.INVITATION_FROM))) throw new Error('mail_unavailable');
 // Trim trailing slashes without a backtracking regex (Sonar S8786).
 let origin = String(suppliedOrigin || (local ? env.LOCAL_APP_ORIGIN || 'http://127.0.0.1:5173' : env.APP_ORIGIN));
 while (origin.endsWith('/')) origin = origin.slice(0, -1);
 // Validate the origin before any generation or delivery side effects.
 const originUrl = new URL(origin);
 if (originUrl.username || originUrl.password || originUrl.pathname !== '/' || originUrl.search || originUrl.hash ||
     (originUrl.protocol !== 'https:' && !(local && originUrl.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(originUrl.hostname)))) {
  throw new Error('invalid_email_url');
 }
 const vapid = vapidConfig(env, local);
 const sendPush = suppliedSendPush || (vapid ? async (target, payload) => {
  const webpush = await loadWebpush();
  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
  await webpush.sendNotification({ endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } }, JSON.stringify(payload), { TTL: 86400 });
 } : null);
 for (let batch = 0; batch < maxGenerationBatches; batch += 1) {
  const candidates = await rpc('worker_due_candidates', { p_now: pNow }) || [];
  if (!Array.isArray(candidates)) throw new Error('invalid_candidates');
  if (!candidates.length) break;
  summary.candidates += candidates.length;
  const notifications = [];
  const deliveries = [];
  const pushItems = [];
  for (const candidate of candidates) {
   try {
    const items = await generateItems(candidate, pNow);
    notifications.push(...(items.notifications || []));
    deliveries.push(...(items.deliveries || []));
    pushItems.push(...(items.push || []));
   } catch (error) {
    summary.generationErrors += 1;
    summary.errors.push(`generation:${errorText(error)}`);
   }
  }
  if (notifications.length || deliveries.length) {
   const saved = await rpc('worker_save_generated', { p_notifications: notifications, p_deliveries: deliveries }) || {};
   summary.notifications += Number(saved.notifications || 0);
   summary.deliveries += Number(saved.deliveries || 0);
  }
  if (pushItems.length) {
   const savedPush = await rpc('worker_save_push_generated', { p_items: pushItems }) || {};
   summary.pushDeliveries += Number(savedPush.push || 0);
  }
  if (candidates.length < 200) break;
 }
 for (let batch = 0; batch < maxDeliveryBatches; batch += 1) {
  const claimed = await rpc('worker_claim_deliveries', { p_limit: 50 }) || [];
  if (!Array.isArray(claimed)) throw new Error('invalid_claimed_deliveries');
  if (!claimed.length) break;
  summary.claimed += claimed.length;
  for (const delivery of claimed) {
   try {
    const payload = delivery.payload;
    const actionUrl = delivery.kind === 'daily'
     ? `${origin}/#declare=${encodeURIComponent(payload.householdId)}`
     : `${origin}/#snapshot=email:${encodeURIComponent(delivery.id)}`;
    const message = await renderEmail({
     kind: delivery.kind,
     language: delivery.language === 'en' ? 'en' : 'fr',
     origin,
     payload,
     actionUrl,
     preferencesUrl: `${origin}/#preferences`,
    });
    await sendMessage({ env, local, fetcher, delivery, message });
    await rpc('worker_finish_delivery', { p_id: delivery.id, p_success: true, p_error: null });
    summary.sent += 1;
   } catch (error) {
   summary.failed += 1;
   summary.errors.push(`delivery:${errorText(error)}`);
   try {
    await rpc('worker_finish_delivery', { p_id: delivery.id, p_success: false, p_error: errorText(error) });
   } catch (finishError) {
    summary.errors.push(`finish:${errorText(finishError)}`);
   }
   }
  }
  if (claimed.length < 50) break;
 }
 for (let batch = 0; batch < maxDeliveryBatches; batch += 1) {
  const claimed = await rpc('worker_claim_push_deliveries', { p_limit: 50 }) || [];
  if (!Array.isArray(claimed)) throw new Error('invalid_claimed_push_deliveries');
  if (!claimed.length) break;
  summary.pushClaimed += claimed.length;
  for (const delivery of claimed) {
   try {
    const targets = await rpc('worker_push_subscriptions', { p_user_id: delivery.user_id }) || [];
    if (!Array.isArray(targets)) throw new Error('invalid_push_subscriptions');
    const message = pushMessage({
     kind: delivery.kind,
     language: delivery.language,
     payload: delivery.payload,
     origin,
     notificationId: delivery.notification_id,
    });
    const payload = { title: message.title, body: message.body, url: message.url };
    if (!targets.length) {
     // Claim already suppresses subscription-less deliveries; this only covers
     // a subscription removed between claim and send.
     await rpc('worker_finish_push_delivery', { p_id: delivery.id, p_success: true, p_error: null });
     continue;
    }
    if (!sendPush) {
     if (!local) throw new Error('push_unavailable');
     // Local preproduction without VAPID keys: simulate the send so the loop
     // stays exercisable end to end; the summary reports it separately.
     summary.pushSimulated += 1;
     await rpc('worker_finish_push_delivery', { p_id: delivery.id, p_success: true, p_error: null });
     continue;
    }
    let sent = 0;
    let lastError = null;
    for (const target of targets) {
     try {
      await sendPush(target, payload);
      await rpc('worker_push_subscription_touch', { p_id: target.id });
      sent += 1;
     } catch (error) {
      const statusCode = Number(error?.statusCode);
      if (statusCode === 404 || statusCode === 410) {
       // Dead subscription: remove it so future claims stop targeting it.
       await rpc('worker_push_subscription_remove', { p_id: target.id });
      } else {
       lastError = errorText(error);
      }
     }
    }
    if (sent < 1) throw new Error(lastError || 'push_failed');
    await rpc('worker_finish_push_delivery', { p_id: delivery.id, p_success: true, p_error: null });
    summary.pushSent += 1;
   } catch (error) {
    summary.pushFailed += 1;
    summary.errors.push(`push:${errorText(error)}`);
    try {
     await rpc('worker_finish_push_delivery', { p_id: delivery.id, p_success: false, p_error: errorText(error) });
    } catch (finishError) {
     summary.errors.push(`push-finish:${errorText(finishError)}`);
    }
   }
  }
  if (claimed.length < 50) break;
 }
 return summary;
}
