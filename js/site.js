/* Small site helpers: back-to-top, offline notice. */
const top = document.getElementById('totop');
if (top) {
  addEventListener('scroll', () => top.classList.toggle('on', scrollY > 700), { passive: true });
  top.addEventListener('click', () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
}
function offlineBar() {
  let bar = document.getElementById('offbar');
  if (navigator.onLine) { bar && bar.remove(); return; }
  if (bar) return;
  bar = document.createElement('div'); bar.id = 'offbar'; bar.setAttribute('role', 'status');
  bar.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:200;background:#d8b98a;color:#232b1f;padding:8px 16px;text-align:center;font:600 .85rem system-ui';
  bar.textContent = 'You are offline. This page still works; forms will send once you are back online.';
  document.body.prepend(bar);
}
addEventListener('online', offlineBar); addEventListener('offline', offlineBar); offlineBar();

/* hero picture is optional: drop it if it failed to load (inline handlers are blocked by the security policy) */
const poster = document.querySelector("img.poster");
if (poster) { const drop = () => poster.remove(); poster.addEventListener("error", drop); if (poster.complete && !poster.naturalWidth) drop(); }

/* header: shrinks on scroll; phone menu; the sticky main action shows after the hero and hides at the waitlist */
const bar = document.getElementById('bar');
if (bar) {
  const shrink = () => bar.classList.toggle('scrolled', scrollY > 16);
  addEventListener('scroll', shrink, { passive: true }); shrink();
  const btn = document.getElementById('menuBtn');
  const setMenu = (open) => { bar.classList.toggle('open', open); if (btn) { btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Close' : 'Menu'; } };
  if (btn) btn.addEventListener('click', () => setMenu(!bar.classList.contains('open')));
  bar.querySelectorAll('nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('open')) { setMenu(false); btn && btn.focus(); } });
}
const cta = document.getElementById('stickyCta'), heroEl = document.querySelector('.hero'), wlEl = document.getElementById('waitlist');
if (cta && heroEl && wlEl && 'IntersectionObserver' in window) {
  let inHero = true, inWait = false;
  const update = () => cta.classList.toggle('on', !inHero && !inWait);
  new IntersectionObserver((e) => { inHero = e[0].isIntersecting; update(); }).observe(heroEl);
  new IntersectionObserver((e) => { inWait = e[0].isIntersecting; update(); }, { threshold: 0.15 }).observe(wlEl);
}

/* hero wordmark: the gradient travels across the letters as you scroll (still when motion is reduced) */
const mark = document.querySelector('h1.mark');
if (mark && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let tick = false;
  const paint = () => { tick = false; const h = (heroEl ? heroEl.offsetHeight : innerHeight) || 1; mark.style.setProperty('--p', Math.min(1, Math.max(0, scrollY / h)).toFixed(3)); };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(paint); } }, { passive: true }); paint();
}

/* the five rooms: tabs with arrow-key support */
const tabs = [...document.querySelectorAll('.rtabs [role=tab]')];
if (tabs.length) {
  const pick = (i, focus) => tabs.forEach((t, k) => {
    const on = k === i; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
    const p = document.getElementById(t.getAttribute('aria-controls')); if (p) p.hidden = !on;
    if (on && focus) t.focus();
  });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(i, false));
    t.addEventListener('keydown', (e) => {
      const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (k === undefined) return; e.preventDefault(); pick((k + tabs.length) % tabs.length, true);
    });
  });
}

/* booking road: the line fills and each step lights up as you reach it (all lit when motion is reduced) */
const route = document.getElementById('route');
if (route && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  route.classList.add('js');
  const steps = [...route.children]; let t2 = false;
  const go = () => {
    t2 = false; const r = route.getBoundingClientRect(), mark = innerHeight * 0.62;
    route.style.setProperty('--prog', Math.min(1, Math.max(0, (mark - r.top) / r.height)).toFixed(3));
    steps.forEach((li) => li.classList.toggle('on', li.getBoundingClientRect().top < mark));
  };
  addEventListener('scroll', () => { if (!t2) { t2 = true; requestAnimationFrame(go); } }, { passive: true }); addEventListener('resize', go); go();
} else if (route) route.querySelectorAll('li').forEach((li) => li.classList.add('on'));

/* scroll and premium extras: progress line, one-time reveals, counters, active menu link, hero drift, cursor ring, label magnet */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (document.body.classList.contains('dep')) {
  const prog = document.createElement('div'); prog.className = 'prog'; prog.setAttribute('aria-hidden', 'true'); document.body.prepend(prog);
  const ph = document.querySelector('.hrow .ph'); let q = false;
  const upd = () => {
    q = false; const max = document.documentElement.scrollHeight - innerHeight;
    prog.style.setProperty('--read', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0);
    if (ph && !calm && scrollY < innerHeight) ph.style.transform = 'translateY(' + Math.min(24, scrollY * 0.06).toFixed(1) + 'px)';
  };
  addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
}
if (!calm && 'IntersectionObserver' in window && document.body.classList.contains('dep') && document.getElementById('features')) {
  const groups = ['.eb', 'main h2', '.sub', '.cream .fb', '.tbl .r', '.air .r', '.ticket', '.contact', '.stats li', '.closeh'];
  const seen = new Set();
  groups.forEach((sel) => document.querySelectorAll(sel).forEach((el) => { if (!seen.has(el) && !el.closest('.hero')) { seen.add(el); el.classList.add('rv'); } }));
  document.documentElement.classList.add('rv-on'); document.body.classList.add('rv-on');
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; const sibs = [...e.target.parentElement.children].filter((n) => n.classList.contains('rv'));
    e.target.style.setProperty('--i', Math.min(5, sibs.indexOf(e.target))); e.target.classList.add('in'); io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  seen.forEach((el) => io.observe(el));
}
const counters = document.querySelectorAll('[data-count]');
if (counters.length && 'IntersectionObserver' in window && !calm) {
  const co = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; co.unobserve(e.target);
    const end = +e.target.dataset.count, t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / 900); e.target.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    e.target.textContent = '0'; requestAnimationFrame(step);
  }), { threshold: 0.6 });
  counters.forEach((n) => co.observe(n));
}
{ /* current section in the phone menu */
  const links = [...document.querySelectorAll('#nav a[href^="#"]')], ids = ['features', 'how', 'airports', 'faq', 'waitlist'];
  if (links.length && 'IntersectionObserver' in window) {
    const so = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => (a.getAttribute('href') === '#' + e.target.id ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'))); }), { rootMargin: '-45% 0px -50% 0px' });
    ids.forEach((id) => { const el = document.getElementById(id); if (el) so.observe(el); });
  }
}
