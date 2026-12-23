// Database Webhook target (Supabase Dashboard > Database > Webhooks, on INSERT of contact_messages and waitlist).
// Emails the address in NOTIFY_TO. The webhook must send header  x-webhook-secret: <WEBHOOK_SECRET>.
import { handler, json, sendEmail } from '../_shared/util.ts';
Deno.serve(handler(async req => {
  if (req.headers.get('x-webhook-secret') !== Deno.env.get('WEBHOOK_SECRET') || !Deno.env.get('WEBHOOK_SECRET')) return json(req, { error: 'forbidden' }, 403);
  const p = await req.json(); const r = p.record ?? {}; const to = Deno.env.get('NOTIFY_TO'); if (!to) return new Response('NOTIFY_TO is not set', { status: 500 });
  if (p.table === 'contact_messages') await sendEmail(to, `New website message from ${String(r.name).slice(0, 60)}`, `From: ${r.name} <${r.email}>\n\n${r.message}`);
  else if (p.table === 'waitlist') await sendEmail(to, 'New waitlist sign-up', `${r.name} <${r.email}> joined the waitlist.`);
  return json(req, { ok: true });
}));
