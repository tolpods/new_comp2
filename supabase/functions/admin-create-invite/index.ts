// Admin creates an invitation: the 7-character code is generated here (server side) and emailed to the investor.
import { handler, json, service, asCaller, caller, normEmail, emailOk, newCode, sendEmail, limit, log } from '../_shared/util.ts';
Deno.serve(handler(async req => {
  const c = await caller(req); if (!c) return json(req, { error: 'not_signed_in' }, 401);
  const { data: ok } = await asCaller(req).rpc('is_admin'); if (ok !== true) return json(req, { error: 'forbidden' }, 403);   // checks admin row AND two-factor session
  if (!(await limit('invite_admin', c.user.id, 60, 3600))) return json(req, { error: 'rate_limited' }, 429);
  const b = await req.json().catch(() => ({})); const name = String(b.name ?? '').trim().slice(0, 120), email = normEmail(b.email), note = String(b.note ?? '').slice(0, 500);
  if (!name || !emailOk(email)) return json(req, { error: 'invalid_input' }, 400);
  const db = service(); const { data: adm } = await db.from('admins').select('id').eq('user_id', c.user.id).single();
  let inv, tries = 0;
  while (!inv && tries++ < 5) { const r = await db.from('invites').insert({ code: newCode(), name, email, note, created_by: adm?.id }).select('id,code').maybeSingle(); if (r.data) inv = r.data; }
  if (!inv) return json(req, { error: 'code_failed' }, 500);
  if (b.send !== false) {
    const link = `${Deno.env.get('SITE_URL') ?? 'https://tolpods.com'}/investors/index.html?c=${inv.code}&e=${encodeURIComponent(email)}`;
    await sendEmail(email, 'Your Tolpods investor invitation', `Hello ${name},\n\nYou are invited to review the Tolpods investment opportunity.\n\nYour invitation code: ${inv.code}\nOr open: ${link}\n\nYou will register, sign a short NDA, then see the presentation.\n\nTolpods`);
  }
  log('invite_created', { invite: inv.id });
  return json(req, { ok: true, invite_id: inv.id, code: inv.code });
}));
