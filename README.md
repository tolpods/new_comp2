# Tolpods website (v3)

Home page, 3D explorer, and the investor portal (login, NDA, details, deck, admin). Plain HTML/CSS/JavaScript plus three.js. No build step.

## Try it now (no accounts needed)
```
python3 -m http.server 8000      # then open http://localhost:8000
```
The investor portal and admin run in **mock mode**: data lives in your browser, "emails" appear in the **Dev mailbox** button, and the **Prototype helper** box shows codes. Admin test login: `kj@tolpods.com`.

## What is real and what is not yet
| Part | Status |
|---|---|
| Pages, design, forms, states, legal drafts, SEO files | Built; tested in a browser (`tests/e2e`) |
| Database (`supabase/migrations`) | Built; 52 automated tests pass on a local Postgres |
| Edge Functions (`supabase/functions`) | Written and syntax-checked; **not yet run against a real Supabase project** |
| Investor and admin portal on the real database | **Not connected yet** (`investors/js/live.js` is ready; `api.js` still uses mock mode) |
| Home waitlist and contact forms | Ready; send to the database once `js/public-config.js` is filled |

## Folders
`docs/` plans, schema, setup steps · `supabase/` database, functions, config · `tests/` database and browser tests · `_headers`, `_redirects` Cloudflare Pages · `investors/` portal.

## Going live
Follow `docs/SETUP_STEPS.md` step by step, then tell Claude it is done so the portal can be connected and tested. Progress: `CHECKLIST.md`.

## Tests
`cd tests && npm install && node db.test.mjs` (database) · `pip install playwright && playwright install chromium && python tests/e2e/run.py` (browser).
