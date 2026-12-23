/* Home page forms: waitlist and contact. They call two database functions (join_waitlist, send_contact);
   the database validates again, rate-limits, and never reveals whether an address is already on the list. */
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './public-config.js';

const MSG = {
  invalid_email: 'That email address does not look right. Please check it and try again.',
  invalid_name: 'Please enter your name.',
  invalid_message: 'Please write a message (up to 4,000 characters).',
  age_required: 'Please confirm that you are 18 or older.',
  rate_limited: 'Too many attempts. Please wait a few minutes and try again.'
};
const NOT_READY = 'Sign-ups are not connected yet. Please email hello@tolpods.com for now.';

async function rpc(fn, args) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw Object.assign(new Error('not_configured'), { friendly: NOT_READY });
  let res;
  try {
    res = await fetch(SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY },
      body: JSON.stringify(args), signal: AbortSignal.timeout(15000)
    });
  } catch { throw Object.assign(new Error('network'), { friendly: 'We could not reach the server. Check your connection and try again.' }); }
  if (res.ok) return res.json();
  let body = {}; try { body = await res.json(); } catch { }
  const key = String(body.message || '').trim();
  throw Object.assign(new Error(key), { friendly: MSG[key] || (res.status === 429 ? MSG.rate_limited : 'Something went wrong on our side. Please try again in a minute.') });
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const RULES = {
  name: v => v.trim() ? '' : 'Enter your name.',
  email: v => !v.trim() ? 'Enter your email address.' : (EMAIL.test(v.trim()) ? '' : 'This email address does not look right (example: you@example.com).'),
  message: v => v.trim() ? '' : 'Write a short message.',
  age: (v, el) => el.checked ? '' : 'Please tick the box to confirm you are 18 or older.'
};
function check(el) {            // mark the exact field, inline, with how to fix it
  const rule = RULES[el.name]; if (!rule) return true;
  const msg = rule(el.value, el); const holder = el.closest('label') || el.parentElement;
  let n = holder.querySelector(':scope > .ferr');
  if (msg) { if (!n) { n = document.createElement('small'); n.className = 'ferr'; n.id = 'e-' + Math.random().toString(36).slice(2, 7); n.style.cssText = 'display:block;margin-top:4px;color:inherit;font:500 .875rem DM Sans,sans-serif'; holder.append(n); } n.textContent = msg; el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', n.id); }
  else { n && n.remove(); el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
  return !msg;
}
function wire(id, fn, build) {
  const f = document.getElementById(id); if (!f) return;
  const btn = f.querySelector('button[type=submit]'), err = f.querySelector('.err'), ok = f.querySelector('.thanks');
  let busy = false;
  f.querySelectorAll('input,textarea').forEach(el => el.addEventListener('blur', () => el.value || el.type === 'checkbox' ? check(el) : 0));   // validate on blur
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return;          // no double submissions
    const bad = [...f.querySelectorAll('input,textarea')].filter(el => !check(el)); if (bad.length) { bad[0].focus(); return; }
    busy = true; btn.disabled = true; const label = btn.textContent; btn.textContent = 'Sending'; btn.classList.add('loading'); err.hidden = true;
    try {
      await rpc(fn, build(new FormData(f)));
      btn.classList.remove('loading'); btn.classList.add('done'); btn.textContent = fn === 'join_waitlist' ? 'You are on the list' : 'Message sent';
      ok.hidden = false; f.querySelectorAll('input,textarea,button').forEach(x => x.disabled = true);
    } catch (x) {
      err.textContent = x.friendly || 'Something went wrong. Please try again.'; err.hidden = false;
      btn.classList.remove('loading'); btn.disabled = false; btn.textContent = label; busy = false;
    }
  });
}
wire('waitForm', 'join_waitlist', d => ({ p_name: d.get('name'), p_email: d.get('email'), p_age_ok: d.get('age') === 'on' }));
wire('contactForm', 'send_contact', d => ({ p_name: d.get('name'), p_email: d.get('email'), p_message: d.get('message') }));
