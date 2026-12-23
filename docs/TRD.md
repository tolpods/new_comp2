# TRD: technical plan (proposed)

## Today
Pure static site: HTML, CSS, ES modules, three.js (vendored). Hosted on GitHub Pages. No server, no database, no build step. The investor portal calls `investors/js/api.js`, which in `mock` mode keeps **everything in the visitor's own browser** (`localStorage` key `tp_investor_db_v1`).

## Architecture (decisions: Supabase, Cloudflare Pages, Resend; you own tolpods.com and can edit DNS)
| Layer | Choice | Why |
|---|---|---|
| Frontend | Keep vanilla JS and the current files. No framework. | You said extend, not rebuild. |
| Database + auth | **Supabase** (managed Postgres, Auth, Row Level Security, Storage, Edge Functions) | Fits a static frontend: the browser talks to Supabase with a public anon key, and RLS decides what each signed-in user can see. Secrets stay in Edge Functions. |
| Server logic | Supabase Edge Functions (Deno) | Invite-code check, OTP gating, NDA/SAFE PDF generation, email sending, rate limits, webhooks. |
| Email | Resend (or similar), via Edge Function | Needs your domain for SPF/DKIM/DMARC. |
| Static hosting | **Cloudflare Pages (decided)**, repo stays on GitHub | Real security headers via `_headers`. |
| Files | Supabase Storage, **private** buckets | Signed NDA/SAFE PDFs. |
| Tests / CI | Playwright + a small SQL/RLS test suite, GitHub Actions | Prove protections work. |

**`api.js` stays the single seam.** Same function names and return shapes (the file already says so), bodies become calls to Supabase and Edge Functions. The portal, admin and deck code do not change.

## Environments
`dev` (local Supabase via CLI), `staging` (own Supabase project), `production` (own project). Separate keys; only the public anon key ever reaches the browser. Service-role key lives only in Edge Function secrets.

## Headers (important limit of GitHub Pages)
GitHub Pages cannot set custom response headers (CSP, HSTS, `X-Frame-Options`, Permissions-Policy). A `<meta>` CSP is a partial substitute only. To meet the Phase 3 header requirements, host the static files on Cloudflare Pages (free; `_headers` file) and keep GitHub as the source repo.

## Certificates
GitHub Pages / Cloudflare issue and renew certificates. Chrome's 15 March 2027 change concerns ECDSA P-256 *CA* keys in a chain; I will inspect the live chain at launch and report.

## Risks I already see
1. Admin emails (`kj@`, `mahesh@`) are hard-coded in public JS: move to the database.
2. One-time codes are generated and checked in the browser today: must move server-side.
3. NDA/SAFE PDFs are built in the browser with jsPDF: move generation to the server and store hash, time and IP.
4. Entity name mismatch: config says "No Fak Tolpods Inc."; footer says "TolPods Inc." Flag for your lawyer; I will not change either.
