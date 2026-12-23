// Stores a signed SAFE. Amount and stage are validated here; the investor can only sign for themselves.
import { handler, json, service, caller, sha256Hex, limit } from '../_shared/util.ts';
Deno.serve(handler(async req => {
  const c = await caller(req); if (!c) return json(req, { error: 'not_signed_in' }, 401);
  if (!(await limit('safe_user', c.user.id, 5, 3600))) return json(req, { error: 'rate_limited' }, 429);
  const b = await req.json().catch(() => ({})); const amount = Number(b.amount), stage = String(b.stage ?? '').slice(0, 40), version = String(b.version ?? '').slice(0, 40);
  if (!(amount > 0 && amount <= 1e9) || !stage || !version || typeof b.pdfBase64 !== 'string' || typeof b.accredited !== 'boolean') return json(req, { error: 'invalid_input' }, 400);
  const pdf = Uint8Array.from(atob(b.pdfBase64), ch => ch.charCodeAt(0));
  if (pdf.length > 3_000_000 || new TextDecoder().decode(pdf.slice(0, 5)) !== '%PDF-') return json(req, { error: 'not_a_pdf' }, 400);
  const db = service(); const { data: inv } = await db.from('investors').select('id').eq('user_id', c.user.id).is('deleted_at', null).single(); if (!inv) return json(req, { error: 'no_investor' }, 403);
  const { data: nda } = await db.from('ndas').select('id').eq('investor_id', inv.id).limit(1); if (!nda?.length) return json(req, { error: 'nda_required' }, 403);   // NDA must come first
  const path = `${inv.id}/safe-${Date.now()}.pdf`;
  const up = await db.storage.from('signed-docs').upload(path, pdf, { contentType: 'application/pdf', upsert: false }); if (up.error) return json(req, { error: 'save_failed' }, 500);
  const sha = await sha256Hex(pdf);
  const { error } = await db.from('safes').insert({ investor_id: inv.id, stage, amount, version, accredited: b.accredited, pdf_path: path, sha256: sha }); if (error) return json(req, { error: 'save_failed' }, 409);
  await db.from('investors').update({ status: 'safe_signed' }).eq('id', inv.id);
  return json(req, { ok: true, sha256: sha });
}));
