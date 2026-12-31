import { metric } from '@vercel/functions';
import { notificationEmail } from './email-templates.mjs';
import { createClient } from '@supabase/supabase-js';

// Same contract as the previous /^[^\s@]+@[^\s@]+\.[^\s@]+$/ check, without the
// super-linear regex backtracking (Sonar S8786): one @, no whitespace, and a
// domain of at least "x.y" with no leading or trailing dot.
function isPlausibleEmail(value) {
  const at = value.indexOf('@');
  if (at <= 0 || value.lastIndexOf('@') !== at || /\s/.test(value)) return false;
  const domain = value.slice(at + 1);
  return domain.length > 2 && domain.includes('.') && !domain.startsWith('.') && !domain.endsWith('.');
}

export function invitationEmail(invite, origin, language) {
  // The fragment never reaches HTTP logs or referrer headers.
  return notificationEmail({ kind: 'invitation', language, origin,
    actionUrl: `${origin}/#invite=${invite.token}`, householdName: invite.householdName,
    recipientEmail: invite.email });
}

export function createInvitationHandler(env, dependencies = {}) {
  const fetcher = dependencies.fetch ?? fetch;
  const clientFactory = dependencies.createClient ?? createClient;
  return async (req, res) => {
    const started = performance.now();
    const respond = (status, body) => {
      metric('invitations.sent', 1, { outcome: status === 200 ? 'success' : 'error' });
      metric('invitations.duration_ms', performance.now() - started);
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify(body));
    };
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return respond(405, { error: 'method_not_allowed' }); }
    const authorization = req.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) return respond(401, { error: 'unauthenticated' });
    const url = env.VITE_SUPABASE_URL;
    const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key || !env.SUPABASE_SECRET_KEY) return respond(503, { error: 'mail_unavailable' });
    const local = !env.VERCEL && env.VITE_APP_ENV === 'preprod' && /^http:\/\/(127\.0\.0\.1|localhost):55321\/?$/.test(url);
    // Never use a request Host or Origin header to construct invitation links.
    const origin = local ? env.LOCAL_APP_ORIGIN || 'http://127.0.0.1:5173' : env.APP_ORIGIN;
    if (!origin || (!local && !/^https:\/\/[^/]+$/.test(origin)) || (!local && (!env.RESEND_API_KEY || !env.INVITATION_FROM))) return respond(503, { error: 'mail_unavailable' });
    const client = clientFactory(url, key, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
    let invite;
    try {
      let body = req.body;
      if (!body) {
        let raw = '';
        for await (const chunk of req) { raw += chunk; if (raw.length > 2048) return respond(413, { error: 'invalid_request' }); }
        body = JSON.parse(raw);
      } else if (typeof body === 'string') body = JSON.parse(body);
      if (typeof body.email !== 'string' || body.email.length > 254 || !isPlausibleEmail(body.email.trim())) return respond(400, { error: 'invalid_email' });
      const { data: identity, error: authError } = await client.auth.getUser();
      if (authError || !identity.user) return respond(401, { error: 'unauthenticated' });
      const worker = clientFactory(url, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data, error } = await worker.rpc('household_invitation_issue', { owner_id: identity.user.id, address: body.email });
      if (error) return respond(error.message.includes('rate_limited') ? 429 : 403, { error: 'invitation_denied' });
      invite = data;
      const message = invitationEmail(invite, origin, body.language);
      const response = await fetcher(local ? 'http://127.0.0.1:55324/api/v1/send' : 'https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(!local ? { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Idempotency-Key': `invitation/${invite.id}` } : {}) },
        body: JSON.stringify(local ? { From: { Email: 'hello@tidykinly.local', Name: 'Tidykinly' }, To: [{ Email: invite.email }], Subject: message.subject, Text: message.text, HTML: message.html } : { from: env.INVITATION_FROM, to: [invite.email], ...message }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error('mail_failed');
      return respond(200, { sent: true });
    } catch {
      // A failed/uncertain send must not leave an invitation that appears successful.
      if (invite) await client.rpc('household_invitation', { action: 'revoke', payload: { id: invite.id } });
      return respond(502, { error: 'mail_failed' });
    }
  };
}
