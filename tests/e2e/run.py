"""Frontend + information-flow tests (mock mode, no backend needed). Run:  pip install playwright && playwright install chromium && python tests/e2e/run.py"""
import re, subprocess, sys, time, os
from playwright.sync_api import sync_playwright
PORT = 8780; B = f'http://127.0.0.1:{PORT}/'
srv = subprocess.Popen([sys.executable, os.path.join(os.path.dirname(__file__), 'serve.py'), str(PORT)]); time.sleep(1)
ok = bad = 0
def t(c, m):
    global ok, bad
    if c: ok += 1; print('  ok  ' + m)
    else: bad += 1; print('  FAIL ' + m)
try:
  with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    def page(w=1360, h=860):
        ctx = br.new_context(viewport={'width': w, 'height': h}); pg = ctx.new_page(); pg.errs = []
        pg.on('pageerror', lambda e: pg.errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and pg.errs.append(m.text)); return pg
    print('Pages load under the production security headers (no CSP or script errors)')
    for path in ['index.html', 'explorer.html', 'privacy.html', 'terms.html', 'cookies.html', '404.html', 'investors/index.html', 'investors/admin.html']:
        pg = page(); pg.goto(B + path); pg.wait_for_timeout(1800 if path in ('index.html', 'explorer.html') else 500)
        t(not pg.errs, f'{path}: no console errors' + (f' ({pg.errs[:1]})' if pg.errs else '')); pg.context.close()
    print('Styling is applied (a missing stylesheet makes pages fall back to plain text)')
    for path in ['index.html', 'privacy.html', 'terms.html', 'cookies.html', '404.html']:
        pg = page(); pg.goto(B + path); pg.wait_for_timeout(300)
        bg = pg.evaluate("(() => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.fillStyle = getComputedStyle(document.body).backgroundColor; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]}, ${d[1]}, ${d[2]})`; })()"); ff = pg.evaluate("getComputedStyle(document.body).fontFamily")
        t(all(abs(a - b) <= 2 for a, b in zip(map(int, bg[4:-1].split(',')), (35, 43, 31))) and 'DM Sans' in ff, f'{path}: dark brand background and DM Sans font applied'); pg.context.close()
    print('Home page')
    for w in (375, 768, 1360):
        pg = page(w, 800); pg.goto(B); pg.wait_for_timeout(800)
        t(pg.evaluate('document.documentElement.scrollWidth') <= w, f'no sideways scrolling at {w}px'); pg.context.close()
    pg = page(); pg.goto(B); pg.wait_for_timeout(1200)
    t(pg.locator('h1').count() == 1, 'exactly one h1'); t(pg.get_attribute('html', 'lang') == 'en', 'lang is set')
    pg.evaluate("document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager')"); pg.wait_for_timeout(1500)
    t(pg.locator('.hrow img').count() == 1 and pg.evaluate("[...document.querySelectorAll('.hrow img')].every(i => i.complete && i.naturalWidth > 0 && i.alt.length > 10 && i.width > 0)"), 'hero pod photo loads, with alt text')
    t(pg.locator('h1').inner_text().strip().lower() == 'tolpods', 'wordmark is the h1')
    t(all(pg.locator(f'nav[aria-label=Main] >> text={x}').count() >= 1 for x in ['Partner with us', 'Book a pod', 'Join waitlist']), 'header has Partner with us, Book a pod and Join waitlist')
    t(pg.locator('.cream .fb').count() == 6 and pg.locator('#features .tbl .r').count() == 5, 'six feature boxes plus five listed below (all 11)')
    t(pg.locator('.rtabs [role=tab]').count() == 5 and pg.locator('.route li').count() == 5, 'five rooms and four booking steps')
    t(pg.locator('nav[aria-label=Main] a:has-text("Partner with us")').first.get_attribute('href') == 'investors/index.html', 'Partner with us leads to the investor site')
    pg.locator('.rt', has_text='Work').click(); t(pg.locator('#rp1').is_visible() and not pg.locator('#rp0').is_visible(), 'clicking a room tab opens its panel')
    pg.locator('.rt[aria-selected=true]').press('ArrowRight'); t(pg.locator('.rt', has_text='Store').get_attribute('aria-selected') == 'true', 'arrow keys move between room tabs')
    pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(300); g0 = pg.evaluate("getComputedStyle(document.querySelector('h1.mark')).backgroundPositionX"); pg.evaluate("scrollTo(0, 400)"); pg.wait_for_timeout(400)
    t(pg.evaluate("getComputedStyle(document.querySelector('h1.mark')).backgroundPositionX") != g0, 'wordmark gradient moves as the page scrolls')
    t(pg.locator('a.skip').count() == 1, 'skip link present')
    for need in ['Everything you need, in', 'How do you', 'Coming soon at your nearest', 'Phoenix Sky Harbor Airport', 'Las Vegas Airport', 'Join the', 'Massage chair', 'On wheels', 'Terminals are built for flow', 'Tolpods is a room of your own', 'Make the in-between feel more your own', 'Relax, recharge and reclaim your layover']:
        t(pg.locator(f'text={need}').count() >= 1, f'wording kept: {need}')
    pg.click('#waitForm button[type=submit]'); pg.wait_for_timeout(200)
    t(pg.locator('#waitForm .ferr').count() >= 2, 'empty waitlist form shows inline field errors')
    pg.context.close()
    print('Waitlist / contact (database call mocked)')
    for mode, expect in [('ok', 'success'), ('bad', 'error')]:
        ctx = br.new_context(); pg = ctx.new_page()
        pg.route('**/js/public-config.js', lambda r: r.fulfill(content_type='text/javascript', body="export const SUPABASE_URL='https://fake.supabase.co';export const SUPABASE_ANON_KEY='anon';"))
        pg.route('https://fake.supabase.co/**', lambda r, q=None, m=mode: r.fulfill(status=200 if m == 'ok' else 400, content_type='application/json', headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'}, body='{"ok":true}' if m == 'ok' else '{"message":"invalid_email"}'))
        pg.goto(B); pg.wait_for_selector('#waitForm'); pg.fill('#waitForm [name=name]', 'Test'); pg.fill('#waitForm [name=email]', 'a@b.co'); pg.check('#waitForm [name=age]'); pg.click('#waitForm button[type=submit]'); pg.wait_for_timeout(2500)
        t(pg.locator('#waitForm .thanks').is_visible() if expect == 'success' else pg.locator('#waitForm .err').is_visible(), f'waitlist {expect} state shows'); ctx.close()
    print('Admin and investor sign-in flow (mock backend)')
    pg = page(); pg.goto(B + 'investors/admin.html'); pg.wait_for_timeout(500)
    t('Admin sign in' in pg.inner_text('body'), 'admin sign-in screen shows')
    pg.fill('input[type=email]', 'kj@tolpods.com'); pg.click('text=Email me a code'); pg.wait_for_timeout(500)
    pg.click('.dev-fab'); pg.wait_for_timeout(300); code = re.search(r'\b(\d{6})\b', pg.inner_text('.dev-list')).group(1); pg.evaluate("document.querySelector('.dev-drawer')?.remove()")
    for i, c in enumerate(code): pg.query_selector_all('.otp input')[i].fill(c)
    pg.click('text=Verify and sign in'); pg.wait_for_timeout(700)
    t('Invite an investor' in pg.inner_text('body'), 'admin signs in with the emailed code')
    t('No invitations yet' in pg.inner_text('body'), 'empty state explains why and offers a next step')
    pg.fill('input[placeholder="Investor name"]', 'Ivy Investor'); pg.fill('input[placeholder="investor@example.com"]', 'ivy@example.com'); pg.click('text=Create & send invite'); pg.wait_for_timeout(600)
    icode = re.search(r'\b([A-HJ-NP-Z2-9]{7})\b', pg.inner_text('table.t')).group(1); t(bool(icode), 'admin creates an invitation with a 7-character code')
    pg.click('.adm-nav button:has-text("Admin users")'); pg.wait_for_timeout(500); t('Admin users' in pg.inner_text('.adm h1'), 'admin users tab opens (no script error)')
    pg.click('.adm-nav button:has-text("Settings")'); pg.wait_for_timeout(400); t('Settings' in pg.inner_text('.adm h1'), 'settings tab opens')
    pg.click('.adm-nav button:has-text("Invite investors")'); pg.wait_for_timeout(400)
    pg.click('a:has-text("Dashboard")'); pg.wait_for_timeout(1200); t('Investor' in pg.inner_text('.adm h1'), 'dashboard opens after admin sign-in')
    for tab_, h1_ in [('Support inbox', 'Support'), ('Activity', 'activity'), ('Investors', 'Investor')]:
        pg.click(f'.adm-nav button:has-text("{tab_}")'); pg.wait_for_timeout(400); t(h1_ in pg.inner_text('.adm h1'), f'dashboard tab: {tab_}')
    t(not pg.errs, 'no script errors in admin tabs and dashboard')
    pg.goto(B + 'investors/admin.html'); pg.wait_for_timeout(600)
    inv = pg.context.new_page(); inv.errs = []; inv.goto(B + 'investors/index.html'); inv.wait_for_timeout(500)
    t(inv.locator('.codes input').count() == 7, 'investor login shows 7 code boxes')
    inv.locator('.codes input').first.click(); inv.evaluate("(c)=>{const i=document.querySelector('.codes input');const d=new DataTransfer();d.setData('text',c);i.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}", icode)
    t(''.join(inv.eval_on_selector_all('.codes input', 'e=>e.map(x=>x.value)')) == icode, 'pasting the code fills all 7 boxes')
    inv.click('text=Continue'); inv.wait_for_timeout(500)
    t('Register' in inv.inner_text('body') or 'Check your email' in inv.inner_text('body'), 'valid code moves to registration')
    if 'Register' in inv.inner_text('body'): inv.click('text=Register and email me a code'); inv.wait_for_timeout(500)
    inv.click('.dev-fab'); inv.wait_for_timeout(300); oc = re.findall(r'\b(\d{6})\b', inv.inner_text('.dev-list'))[0]; inv.evaluate("document.querySelector('.dev-drawer')?.remove()")
    for i, c in enumerate(oc): inv.query_selector_all('.otp input')[i].fill(c)
    inv.click('text=Verify and sign in'); inv.wait_for_timeout(900)
    t('details' in inv.inner_text('body').lower() or 'Your' in inv.inner_text('body'), 'investor signs in and reaches the details step')
    inv.goto(B + 'investors/index.html'); inv.wait_for_timeout(300)
    inv.evaluate("sessionStorage.setItem('tp_expired','1');sessionStorage.removeItem('tp_inv_session_investor')"); inv.reload(); inv.wait_for_timeout(500)
    t('signed out after' in inv.inner_text('body'), 'expired session explains why and says work was saved')
    t(not inv.errs and not pg.errs, 'no script errors during the flow')
    br.close()
finally:
    srv.terminate()
print(f'\n{ok} passed, {bad} failed'); sys.exit(1 if bad else 0)
