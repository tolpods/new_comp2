// Shared helpers for Tolpods Edge Functions (Deno). Secrets come from function secrets, never from the browser.
import { createClient, SupabaseClient } from 'npm:@supabase/supabase-js@2';

const ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ?? 'https://tolpods.com,https://www.tolpods.com').split(',').map(s => s.trim());
export function cors(req: Request): Record<string, string> {
  const o = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],   // never "*" on authenticated endpoints
    'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Vary': 'Origin',
  };
}
export const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export const service = (): SupabaseClient => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
export const anon = (): SupabaseClient => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { auth: { persistSession: false } });
/** Client that acts as the signed-in caller (their JWT), so row-level security applies. */
export const asCaller = (req: Request): SupabaseClient => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!,
  { auth: { persistSession: false }, global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });

export async function caller(req: Request) {
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!jwt) return null;
  const { data, error } = await service().auth.getUser(jwt);
  if (error || !data.user) return null;
  const aal = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).aal ?? 'aal1';
  return { user: data.user, aal: aal as string, jwt };
}
export const ip = (req: Request) => (req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for') ?? 'unknown').split(',')[0].trim();
export async function limit(bucket: string, key: string, max: number, windowS: number): Promise<boolean> {
  const { error } = await service().rpc('rate_limit', { p_bucket: bucket, p_key: key, p_max: max, p_window_s: windowS });
  return !error;      // error 'rate_limited' => refuse
}
export const normEmail = (s: unknown) => String(s ?? '').trim().toLowerCase();
export const emailOk = (s: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s) && s.length <= 254;
const CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';        // no 0/O/1/I
export function newCode(len = 7) { const a = crypto.getRandomValues(new Uint8Array(len)); return Array.from(a, x => CH[x % CH.length]).join(''); }
export async function sha256Hex(buf: ArrayBuffer | Uint8Array) { const d = await crypto.subtle.digest('SHA-256', buf as BufferSource); return Array.from(new Uint8Array(d), b => b.toString(16).padStart(2, '0')).join(''); }

export async function sendEmail(to: string, subject: string, text: string) {
  const key = Deno.env.get('RESEND_API_KEY'); if (!key) throw new Error('RESEND_API_KEY not set');
  for (let i = 0; i < 3; i++) {                                    // retry with increasing waits; sending is safe to retry only on network/5xx
    try {
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: Deno.env.get('EMAIL_FROM') ?? 'Tolpods <noreply@tolpods.com>', to, subject, text }), signal: AbortSignal.timeout(10000) });
      if (r.ok) return; if (r.status < 500 && r.status !== 429) throw new Error('email_rejected_' + r.status);
    } catch (e) { if (i === 2) throw e; }
    await new Promise(res => setTimeout(res, 400 * 2 ** i));
  }
  throw new Error('email_failed');
}
export const log = (event: string, extra: Record<string, unknown> = {}) => console.log(JSON.stringify({ at: new Date().toISOString(), event, ...extra }));   // never log codes, tokens or full personal data
export function handler(fn: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    if (req.method !== 'POST') return json(req, { error: 'method_not_allowed' }, 405);
    if (Number(req.headers.get('content-length') ?? 0) > 3_000_000) return json(req, { error: 'too_large' }, 413);
    try { return await fn(req); } catch (e) { log('error', { msg: String((e as Error).message).slice(0, 200) }); return json(req, { error: 'server_error' }, 500); }
  };
}
