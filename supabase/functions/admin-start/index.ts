// Admin sign-in step 1: if the email is an admin, Supabase Auth emails a one-time code. Same answer either way.
import { handler, json, service, anon, limit, ip, normEmail, emailOk } from '../_shared/util.ts';
Deno.serve(handler(async req => {
  const email = normEmail((await req.json().catch(() => ({}))).email);
  if (!(await limit('adm_start_ip', ip(req), 8, 600)) || !(await limit('adm_start_email', email || 'none', 5, 900))) return json(req, { error: 'rate_limited' }, 429);
  if (emailOk(email)) { const { data } = await service().from('admins').select('id').eq('email', email).maybeSingle(); if (data) await anon().auth.signInWithOtp({ email, options: { shouldCreateUser: true } }); }
  return json(req, { ok: true });
}));
