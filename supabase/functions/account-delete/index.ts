// Deletes the investor's account after an explicit confirmation word. Soft delete now; purge_deleted_accounts() anonymises after 30 days.
import { handler, json, service, caller } from '../_shared/util.ts';
Deno.serve(handler(async req => {
  const c = await caller(req); if (!c) return json(req, { error: 'not_signed_in' }, 401);
  if ((await req.json().catch(() => ({}))).confirm !== 'DELETE') return json(req, { error: 'confirmation_required' }, 400);
  const db = service();
  await db.from('investors').update({ deleted_at: new Date().toISOString() }).eq('user_id', c.user.id);
  await db.auth.admin.signOut(c.jwt, 'global');
  return json(req, { ok: true });
}));
