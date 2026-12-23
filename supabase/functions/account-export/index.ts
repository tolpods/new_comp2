// Gives the signed-in investor a JSON copy of their data (their own rows only).
import { handler, json, service, caller } from '../_shared/util.ts';
Deno.serve(handler(async req => {
  const c = await caller(req); if (!c) return json(req, { error: 'not_signed_in' }, 401);
  const db = service(); const { data: inv } = await db.from('investors').select('*').eq('user_id', c.user.id).maybeSingle();
  if (!inv) return json(req, { ok: true, data: { email: c.user.email } });
  const t = async (n: string) => (await db.from(n).select('*').eq('investor_id', inv.id)).data ?? [];
  return json(req, { ok: true, data: { investor: inv, ndas: (await t('ndas')).map(({ pdf_path: _p, ...r }) => r), choices: await t('choices'), safes: (await t('safes')).map(({ pdf_path: _p, ...r }) => r), survey: await t('survey_answers'), tickets: await t('tickets') } });
}));
