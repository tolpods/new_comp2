/* LIVE backend client (Supabase). Used only when CONFIG.mode === 'live'. Not wired into api.js yet: see README, "Going live".
   Sign-in is two steps for everyone: (1) an Edge Function checks the invitation/admin row and asks Supabase Auth to email a code;
   (2) the browser verifies the code with Supabase Auth. Admins must then pass TOTP two-factor (aal2); the database enforces it. */
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../../js/public-config.js';
let sb;
export async function client() {
  if (sb) return sb;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('Supabase is not configured (js/public-config.js).');
  const { createClient } = await import('../vendor/supabase.esm.js');
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  return sb;
}
async function fn(name, body) {
  const c = await client(); const { data, error } = await c.functions.invoke(name, { body });
  if (error) { let m = 'error'; try { m = (await error.context.json()).error; } catch { } return { ok: false, error: m }; }
  return data;
}
export const investorStart = (code, email) => fn('investor-start', { code, email });
export const adminStart = email => fn('admin-start', { email });
export async function verifyCode(email, token) {
  const c = await client(); const { data, error } = await c.auth.verifyOtp({ email, token: String(token).trim(), type: 'email' });
  return error ? { ok: false, error: 'That code is wrong or has expired.' } : { ok: true, user: data.user };
}
export const investorClaim = () => fn('investor-claim', {});
export const adminClaim = () => fn('admin-claim', {});
export const createInvite = ({ name, email, note, send = true }) => fn('admin-create-invite', { name, email, note, send });
export const signNda = ({ signerName, version, pdfBase64 }) => fn('nda-sign', { signerName, version, pdfBase64 });
export const signSafe = o => fn('safe-sign', o);
export const exportMyData = () => fn('account-export', {});
export const deleteMyAccount = () => fn('account-delete', { confirm: 'DELETE' });
/* two-factor for admins */
export async function mfaEnroll() { const c = await client(); const { data, error } = await c.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Tolpods admin' }); return error ? { ok: false, error: error.message } : { ok: true, id: data.id, qr: data.totp.qr_code, secret: data.totp.secret }; }
export async function mfaVerify(factorId, code) {
  const c = await client(); const ch = await c.auth.mfa.challenge({ factorId }); if (ch.error) return { ok: false, error: 'Could not start the check.' };
  const v = await c.auth.mfa.verify({ factorId, challengeId: ch.data.id, code: String(code).trim() }); return v.error ? { ok: false, error: 'That code is not right.' } : { ok: true };
}
export async function signOut(everywhere = false) { const c = await client(); await c.auth.signOut({ scope: everywhere ? 'global' : 'local' }); }
