import { h, $, fmtDate, toast, modal, download, esc } from './util.js';
import * as API from './api.js';
import { CONFIG } from './config.js';

export const markSvg = (c1 = '#5f7a56', c2 = '#987347', w = 46) => `<svg width="${w}" height="${w * 52 / 96}" viewBox="0 0 96 52" aria-hidden="true"><rect x="2.5" y="2.5" width="91" height="47" rx="23.5" fill="none" stroke="${c1}" stroke-width="5"/><g fill="none" stroke="${c2}" stroke-linecap="round" stroke-linejoin="round" transform="translate(48,26) scale(.92) translate(-48,-27)"><path d="M28 18 L43 31 H57 L71 22" stroke-width="5"/><path d="M25.5 15.5 L29.5 19" stroke-width="7.7"/><path d="M50 31 V38.5 M41 39 H59" stroke-width="3.6"/></g></svg>`;
export const brand = (sub = 'Investors', href = 'index.html') => h('a', { class: 'brand', href, html: markSvg() + '<span>Tolpods</span><small>' + esc(sub) + '</small>' });

/* ---- Dev mailbox (mock mode only): shows every email the system "sends" ---- */
export function mountMailbox() {
  if (CONFIG.mode !== 'mock') return;
  const fab = h('button', { class: 'dev-fab', 'aria-label': 'Open dev mailbox' }, '✉ Dev mailbox ', h('b', {}, '0'));
  document.body.append(fab);
  const count = () => { fab.querySelector('b').textContent = API.mailbox().length; };
  count(); setInterval(count, 1500);
  fab.onclick = () => {
    const list = h('div', { class: 'dev-list' });
    const draw = () => {
      list.replaceChildren(...(API.mailbox().length ? API.mailbox().map(m => {
        const codes = [...new Set([...(m.text.match(/\b\d{6}\b/g) || []), ...(m.text.match(/Your invitation code: ([A-Z0-9]{5,7})/) || []).slice(1)])];
        const hasLink = /https?:\/\/\S+/.exec(m.text);
        return h('div', { class: 'mail' },
          h('div', { class: 'mh' }, h('span', {}, 'To: ' + m.to), h('span', {}, fmtDate(m.at))),
          h('b', { class: 's' }, m.subject),
          m.kind === 'invite' ? h('div', { class: 'fine', style: 'margin-top:6px' }, 'Invitation code - sign in with ', h('b', {}, m.to), ' and this code:') : null,
          ...codes.filter(c => m.kind === 'otp' || m.kind === 'invite').map(c => h('span', { class: 'codechip', title: 'Click to copy', onclick: () => { navigator.clipboard?.writeText(c); toast('Copied ' + c); } }, c)),
          hasLink && m.kind === 'invite' ? h('div', {}, h('a', { href: hasLink[0].replace(/[).,]+$/, ''), class: 'btn sm', style: 'margin-top:8px', target: '_blank' }, 'Open invitation link')) : null,
          h('pre', {}, m.text),
          ...(m.attachments || []).map(a => h('button', { class: 'btn ghost sm att', onclick: () => download(a.name, a.dataUrl) }, '⬇ ' + a.name)));
      }) : [h('p', { style: 'padding:20px;text-align:center' }, 'No emails sent yet.')]));
    };
    draw(); const iv = setInterval(draw, 1500);
    const drawer = h('div', { class: 'dev-drawer', role: 'dialog', 'aria-label': 'Dev mailbox' },
      h('div', { class: 'dev-h' }, h('h3', {}, 'Dev mailbox'), h('button', { class: 'btn sm', title: 'Creates a demo investor and the invitation email with a 7-character code', onclick: () => { const r = API.createDemoInvite(new URL('index.html', location.href).href); if (!r.ok) return toast(r.error, 'err'); draw(); count(); toast('Sample invitation created: ' + r.invite.code); } }, '＋ Sample investor invite'), h('button', { class: 'btn ghost sm', onclick: () => { API.clearMailbox(); draw(); count(); } }, 'Clear'), h('button', { class: 'x', 'aria-label': 'Close', onclick: () => { clearInterval(iv); drawer.remove(); } }, '×')),
      h('div', { class: 'dev-sub' }, 'Prototype mode: emails are not really sent. In production this becomes your email service.'), list);
    document.body.append(drawer);
  };
}

/* ---- Investor support / trouble signing in ---- */
export function supportModal({ kind = 'help', email = '', name = '' } = {}) {
  const inEmail = h('input', { class: 'inp', type: 'email', value: email, placeholder: 'you@example.com', autocomplete: 'email' });
  const inName = h('input', { class: 'inp', value: name, placeholder: 'Your name', autocomplete: 'name' });
  const inMsg = h('textarea', { class: 'inp', rows: 5, placeholder: kind === 'signin' ? "e.g. I didn't get my one-time code / my invitation code isn't accepted." : 'Ask us anything about the presentation, the NDA or the SAFE.' });
  const err = h('div', { class: 'err-t' });
  const body = h('div', {}, h('p', {}, kind === 'signin' ? 'Tell us what happened and a team member will email you, usually within one business day.' : 'Send us a question and we will reply by email.'),
    h('div', { class: 'field' }, h('label', {}, 'Your name'), inName), h('div', { class: 'field' }, h('label', {}, 'Email'), inEmail), h('div', { class: 'field' }, h('label', {}, kind === 'signin' ? 'What went wrong?' : 'Your question'), inMsg), err);
  modal(kind === 'signin' ? 'Trouble with your code?' : 'Investor help', body, { actions: [{ label: 'Cancel', kind: 'ghost', run: c => c() }, { label: 'Send message', run: c => { const r = API.createTicket({ name: inName.value, email: inEmail.value, kind, message: inMsg.value }); if (!r.ok) { err.textContent = r.error; return; } toast('Message sent. Reference ' + r.id); c(); } }] });
}

/* Invitation code as separate boxes: auto-advance, backspace, paste. Exposes .value like a normal input. */
export function codeBoxes(len, initial = '', label = 'Invitation code') {
  const wrap = h('div', { class: 'codes', role: 'group', 'aria-label': label });
  const boxes = Array.from({ length: len }, (_, i) => h('input', { maxlength: 1, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': `${label}, character ${i + 1} of ${len}` }));
  const clean = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  boxes.forEach((b, i) => {
    b.addEventListener('input', () => { b.value = clean(b.value).slice(-1); if (b.value && boxes[i + 1]) boxes[i + 1].focus(); });
    b.addEventListener('keydown', e => { if (e.key === 'Backspace' && !b.value && boxes[i - 1]) { boxes[i - 1].focus(); boxes[i - 1].value = ''; } if (e.key === 'ArrowLeft' && boxes[i - 1]) boxes[i - 1].focus(); if (e.key === 'ArrowRight' && boxes[i + 1]) boxes[i + 1].focus(); });
    b.addEventListener('paste', e => { const t = clean(e.clipboardData.getData('text')).slice(0, len); if (!t) return; e.preventDefault(); boxes.forEach((x, j) => x.value = t[j] || ''); boxes[Math.min(t.length, len - 1)].focus(); });
    b.addEventListener('focus', () => b.select());
  });
  wrap.append(...boxes);
  Object.defineProperty(wrap, 'value', { get: () => boxes.map(b => b.value).join(''), set: v => { const t = clean(v); boxes.forEach((b, i) => b.value = t[i] || ''); } });
  const first = wrap.focus.bind(wrap); wrap.focus = () => (boxes.find(b => !b.value) || boxes[0]).focus();
  wrap.value = initial;
  return wrap;
}

/* Offline notice on every sign-in/admin/portal page. */
function offlineBar() {
  let bar = document.getElementById('offbar');
  if (navigator.onLine) { bar && bar.remove(); return; }
  if (bar) return;
  bar = h('div', { id: 'offbar', role: 'status' }, 'You are offline. What you already typed is kept; saving and sign-in need a connection.');
  document.body.prepend(bar);
}
addEventListener('online', offlineBar); addEventListener('offline', offlineBar); offlineBar();
/* Skip link for keyboard users. */
if (!document.querySelector('.skip')) { const a = h('a', { class: 'skip', href: '#app' }, 'Skip to content'); document.addEventListener('DOMContentLoaded', () => document.body.prepend(a)); if (document.readyState !== 'loading') document.body.prepend(a); }
