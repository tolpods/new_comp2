"""Premium-pass checks on the home page: grid alignment, keyboard use, menu, sticky action, reduced motion, 320px.
Run with the site served at http://127.0.0.1:8830/ (any static server)."""
import sys, json
from playwright.sync_api import sync_playwright
B = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8830/index.html'
ok = fail = 0
def t(c, m):
    global ok, fail
    print(('  ok  ' if c else '  FAIL ') + m); ok += c; fail += (not c)
JS_LEFTS = """() => { const q = (s, i=0) => { const e = document.querySelectorAll(s)[i]; return e ? Math.round(e.getBoundingClientRect().left) : null; };
 return { logo: q('.brand'), pre: q('.hero .pre'), mark: q('h1.mark'), lead: q('.lead .rr'), shot1: q('.shots figure',0), shot2: q('.shots figure',1), shot3: q('.shots figure',2),
  stmt: q('.stmt h2'), room: q('.rooms h3'), roomText: q('.rooms p'), featH: q('#featH'), fb1: q('.fb',0), fb2: q('.fb',1), tbl: q('.tbl .r > div'), tblText: q('.tbl .r > p'),
  how: q('#howH'), gate1: q('.gates li',0), air: q('.air .flap'), airName: q('.air .nm'), faqH: q('#faqH'), faq: q('.faq'), ticket: q('.ticket'), contact: q('.contact'), foot: q('.site-foot span') }; }"""
with sync_playwright() as p:
    b = p.chromium.launch()
    for w in (1440, 768, 375):
        pg = b.new_page(viewport={'width': w, 'height': 900}); pg.goto(B); pg.wait_for_timeout(800)
        L = pg.evaluate(JS_LEFTS); vals = sorted({v for k, v in L.items() if v is not None and k not in ('gate1',)})
        print(w, 'left edges:', L); print(w, 'distinct vertical lines (excluding the four step columns):', vals)
        if w == 1440: t(len(vals) <= 3, f'1440px: three or fewer vertical alignment lines ({vals})')
        pg.evaluate("""() => { const o = document.createElement('div'); o.id='ov'; o.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:24px;padding:0 var(--pad)'; for (let i=0;i<12;i++){const c=document.createElement('i'); c.style.cssText='background:rgba(255,0,80,.12);outline:1px solid rgba(255,0,80,.35)'; o.append(c);} document.body.append(o); }""")
        if w == 1440:
            pg.evaluate("window.scrollTo(0, 1180)"); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/grid-1440.png')
        pg.close()
    # 320: no sideways scroll
    pg = b.new_page(viewport={'width': 320, 'height': 700}); pg.goto(B); pg.wait_for_timeout(600)
    t(pg.evaluate('document.documentElement.scrollWidth') <= 320, 'no sideways scroll at 320px'); pg.close()
    # keyboard
    pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.goto(B); pg.wait_for_timeout(500)
    seen = []
    for i in range(14):
        pg.keyboard.press('Tab'); seen.append(pg.evaluate("(() => { const e = document.activeElement; const s = getComputedStyle(e); return [e.tagName, (e.textContent||'').trim().slice(0,18), s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2]; })()"))
    t(all(x[2] for x in seen), 'keyboard: every one of the first 14 tab stops shows a visible focus ring')
    t(seen[0][1].startswith('Skip'), 'keyboard: first tab stop is the skip link')
    pg.keyboard.press('Enter') if False else None
    pg.close()
    # phone: menu, escape, sticky action
    pg = b.new_page(viewport={'width': 375, 'height': 800}); pg.goto(B); pg.wait_for_timeout(500)
    t(not pg.locator('#stickyCta').evaluate("e => e.classList.contains('on')"), 'phone: sticky action hidden while the hero is on screen')
    pg.click('#menuBtn'); t(pg.get_attribute('#menuBtn', 'aria-expanded') == 'true' and pg.locator('#nav a.jn').is_visible(), 'phone: menu opens')
    pg.keyboard.press('Escape'); t(pg.get_attribute('#menuBtn', 'aria-expanded') == 'false', 'phone: Escape closes the menu')
    pg.evaluate("document.querySelector('#features').scrollIntoView()"); pg.wait_for_timeout(500)
    t(pg.locator('#stickyCta').evaluate("e => e.classList.contains('on')"), 'phone: sticky Join the waitlist shows after the hero')
    pg.evaluate("document.querySelector('#waitlist').scrollIntoView()"); pg.wait_for_timeout(1800)
    t(not pg.locator('#stickyCta').evaluate("e => e.classList.contains('on')"), 'phone: sticky action hides at the waitlist form')
    pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(300)
    t(pg.evaluate("[...document.querySelectorAll('a,button,summary')].filter(e => e.offsetParent && e.getBoundingClientRect().height && !e.closest('.sr')).every(e => e.getBoundingClientRect().height >= 43.5 || getComputedStyle(e).display === 'inline')"), 'phone: tap targets are at least 44px tall')
    pg.close()
    # header shrinks
    pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.goto(B); pg.wait_for_timeout(400)
    h0 = pg.evaluate("document.getElementById('bar').getBoundingClientRect().height"); pg.evaluate("scrollTo(0,600)"); pg.wait_for_timeout(600)
    h1 = pg.evaluate("document.getElementById('bar').getBoundingClientRect().height"); t(h1 < h0, f'header shrinks on scroll ({h0:.0f}px to {h1:.0f}px)'); pg.close()
    # one primary per view (hero)
    pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.goto(B); pg.wait_for_timeout(500)
    n = pg.evaluate("[...document.querySelectorAll('a.primary, .btn.primary')].filter(e => { const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }).length")
    t(n == 1, f'one filled primary button in the first view ({n})'); pg.close()
    # reduced motion
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce'); pg = ctx.new_page(); pg.goto(B); pg.wait_for_timeout(400)
    t(pg.evaluate("getComputedStyle(document.querySelector('h1.mark')).animationName") == 'none', 'reduced motion: hero animation is off'); ctx.close()
    # remove-list
    pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.goto(B)
    txt = pg.inner_text('main'); t('\u2014' not in txt, 'no em dashes in the copy')
    t(pg.evaluate("[...document.querySelectorAll('main *')].every(e => getComputedStyle(e).fontStyle !== 'italic')"), 'no italic text')
    t(pg.evaluate("[...document.querySelectorAll('main *')].filter(e => getComputedStyle(e).textTransform === 'uppercase').map(e => e.className).join() === 'mark'"), 'sentence case everywhere except the wordmark')
    pg.close(); b.close()
print(f'{ok} passed, {fail} failed'); sys.exit(1 if fail else 0)
