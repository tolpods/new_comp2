// Step 1 of investor sign-in. Checks the invitation code + email, then asks Supabase Auth to email a one-time code.
// ALWAYS answers {ok:true} so nobody can find out which codes or emails exist.
import { handler, json, service, anon, limit, ip, normEmail, emailOk, log } from '../_shared/util.ts';
Deno.serve(handler(async req => {
  const b = await req.json().catch(() => ({})); const code = String(b.code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); const email = normEmail(b.email);
  if (!(await limit('inv_start_ip', ip(req), 10, 600)) || !(await limit('inv_start_code', code || 'none', 6, 900))) return json(req, { error: 'rate_limited' }, 429);
  if (code.length !== 7 || !emailOk(email)) return json(req, { ok: true });
  const db = service();
  const { data: inv } = await db.from('invites').select('id,email,status').eq('code', code).maybeSingle();
  const { data: existing } = await db.from('investors').select('id').eq('email', email).is('deleted_at', null).maybeSingle();
  const valid = inv && inv.status !== 'revoked' && inv.email === email && (inv.status === 'invited' || existing);
  if (valid) { const { error } = await anon().auth.signInWithOtp({ email, options: { shouldCreateUser: true } }); if (error) log('otp_error', { code: error.status }); else log('investor_otp_sent'); }
  return json(req, { ok: true });
}));
