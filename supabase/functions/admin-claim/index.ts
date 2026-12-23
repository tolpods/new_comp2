// Admin sign-in step 2: link the auth user to the admin row. Two-factor (TOTP) is then enrolled/verified in the browser with
// supabase.auth.mfa.*; the database only honours admin rights for aal2 sessions (see is_admin() in migration 0002).
import { handler, json, service, caller } from '../_shared/util.ts';
Deno.serve(handler(async req => {
  const c = await caller(req); if (!c) return json(req, { error: 'not_signed_in' }, 401);
  const db = service(), email = (c.user.email ?? '').toLowerCase();
  const { data: a } = await db.from('admins').select('id,role,user_id').eq('email', email).maybeSingle();
  if (!a) { await db.auth.admin.signOut(c.jwt, 'global'); return json(req, { error: 'not_admin' }, 403); }
  if (!a.user_id) await db.from('admins').update({ user_id: c.user.id }).eq('id', a.id).is('user_id', null);
  else if (a.user_id !== c.user.id) return json(req, { error: 'conflict' }, 409);
  const { data: f } = await db.auth.admin.mfa.listFactors({ userId: c.user.id });
  return json(req, { ok: true, role: a.role, mfa_enrolled: (f?.factors ?? []).some((x: { status: string }) => x.status === 'verified'), aal: c.aal });
}));
