// Step 2, after the browser verified the one-time code with Supabase Auth. Links the new user to their invitation.
import { handler, json, service, caller } from '../_shared/util.ts';
Deno.serve(handler(async req => {
  const c = await caller(req); if (!c) return json(req, { error: 'not_signed_in' }, 401);
  const db = service(), email = (c.user.email ?? '').toLowerCase();
  const { data: mine } = await db.from('investors').select('id,status').eq('user_id', c.user.id).maybeSingle();
  if (mine) return json(req, { ok: true, investor_id: mine.id });
  const { data: inv } = await db.from('invites').select('id,name,status').eq('email', email).eq('status', 'invited').order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (!inv) { await db.auth.admin.signOut(c.jwt, 'global'); return json(req, { error: 'no_invitation' }, 403); }
  const { data: row, error } = await db.from('investors').insert({ user_id: c.user.id, invite_id: inv.id, email, name: inv.name }).select('id').single();
  if (error) return json(req, { error: 'claim_failed' }, 409);
  await db.from('invites').update({ status: 'used', used_at: new Date().toISOString() }).eq('id', inv.id).eq('status', 'invited');   // single use
  await db.from('events').insert({ investor_id: row.id, type: 'signin', detail: 'first sign-in' });
  return json(req, { ok: true, investor_id: row.id });
}));
