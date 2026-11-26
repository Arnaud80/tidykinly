import { createClient } from '@supabase/supabase-js';
import { metric } from '@vercel/functions';

// Possession of a live, recipient-bound email link proves the invited address.
// Never update, confirm or reset an existing account through this endpoint.
export function createInvitationSignupHandler(env, dependencies = {}) {
  const factory = dependencies.createClient ?? createClient;
  return async (req, res) => {
    const started = performance.now();
    const respond = (status, body) => {
      metric('invitation_signup.attempts', 1, { outcome: status === 200 ? 'success' : 'error' });
      metric('invitation_signup.duration_ms', performance.now() - started);
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify(body));
    };
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return respond(405, { error: 'method_not_allowed' }); }
    const url = env.VITE_SUPABASE_URL;
    if (!url || !env.SUPABASE_SECRET_KEY || (env.VITE_APP_ENV === 'preprod' && !/^http:\/\/(127\.0\.0\.1|localhost):55321$/.test(url))) return respond(503, { error: 'signup_unavailable' });
    try {
      let body = req.body;
      if (!body) {
        let raw = '';
        for await (const chunk of req) { raw += chunk; if (raw.length > 4096) return respond(413, { error: 'invalid_request' }); }
        body = JSON.parse(raw);
      } else if (typeof body === 'string') body = JSON.parse(body);
      if (!body || typeof body.token !== 'string' || !/^[a-f0-9]{32}$/.test(body.token) ||
          typeof body.email !== 'string' || body.email.length > 254 ||
          typeof body.password !== 'string' || body.password.length < 8 || Buffer.byteLength(body.password) > 72) return respond(400, { error: 'invalid_request' });
      const worker = factory(url, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data: recipient, error } = await worker.rpc('household_invitation_signup_claim', { token: body.token, address: body.email });
      if (error || !recipient?.email) return respond(403, { error: 'invalid_invitation' });
      const created = await worker.auth.admin.createUser({ email: recipient.email, password: body.password,
        email_confirm: true, user_metadata: { language: body.language === 'en' ? 'en' : 'fr' } });
      // Duplicate accounts are never modified. No user data or provider errors leak.
      if (created.error || !created.data.user) return respond(409, { error: 'signup_failed' });
      return respond(200, { created: true });
    } catch { return respond(502, { error: 'signup_failed' }); }
  };
}
