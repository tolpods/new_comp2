# CHECKLIST

Status: **Done**, **N/A** (with reason), **Needs me**, or **Planned** (not started; waiting for plan approval). Proof column gets the file or test as each item is finished.


## Phase 0

| Item | Status | Proof |
|---|---|---|
| PRD, TRD, APP_FLOW, DESIGN_BRIEF, BACKEND_SCHEMA, IMPLEMENTATION_PLAN | Done (draft) | docs/*.md |
| Mocked / localStorage inventory | Done | docs/INVENTORY_MOCKED.md |
| Database recommendation + alternative + cost | Done | docs/DECISIONS.md (Supabase approved) |
| Feature shortlist for Phase 4 | Needs me | see questions |

## Phase 1 Database

| Item | Status | Proof |
|---|---|---|
| Env-var connection, dev/staging/prod separation | Done (needs you to create projects) | SETUP_STEPS.md, .env.example, js/public-config.js |
| Versioned migrations, FKs, constraints, dev-only seed | Done | supabase/migrations/0001, seed.sql; tests 'Constraints' |
| RLS on every exposed table, policy per operation | Done | 0002_security.sql; test 'RLS is ON for all N tables' |
| Least-privilege DB user; no service key in browser | Done | revoke-all-then-grant in 0002; anon tests; public-config.js has the anon key only |
| Parameterized queries only | Done | no dynamic SQL in any function |
| Indexes, no N+1, pagination | Partial: indexes done; pagination arrives with the admin lists (Phase 2) | indexes in 0001 |
| Connection pooling | N/A: the browser uses Supabase's REST API, which pools server-side | TRD.md |
| Transactions + double-booking prevention (exclusion constraint) | Done | bookings exclusion constraint; tests 'Bookings' |
| UTC times; soft-delete/purge rule | Done | timestamptz everywhere; purge_deleted_accounts() |
| Encrypt sensitive data at rest | Partial: platform disk encryption; column-level encryption of the address block decided in Phase 2 | none yet |
| Replace mocked data (INVENTORY_MOCKED.md) | Partial: waitlist + contact done; investor/admin portal moves in Phase 2 (needs real sign-in) | js/forms.js |
| Backups + tested restore + rollback plan | Partial: rollback files + automated restore rehearsal done; a real Supabase restore Needs me | docs/ROLLBACK_AND_BACKUPS.md |

## Phase 2 Auth

| Item | Status | Proof |
|---|---|---|
| Maintained auth provider (no home-made crypto) | Planned |  |
| Sign up/verify/sign in/out/reset/change/account page (email-code flow; passwords only if you want them) | Planned |  |
| Single-use 15-minute links, no account enumeration | Planned |  |
| Secure/HttpOnly/SameSite cookies, new session at login | Planned |  |
| Server-side authn + authz on every protected action | Planned |  |
| IDOR tests | Planned |  |
| Admin routes role-checked server-side | Planned |  |
| 2FA (required for admins), sign out all devices | Planned |  |
| Rate limit login/sign-up/reset/verify | Planned |  |
| Session expiry saves work and returns to same place | Planned |  |
| Export + delete account with confirmation | Planned |  |
| Password show/hide + password-manager support (N/A if no passwords) | Planned |  |

## Phase 3 Security

| Item | Status | Proof |
|---|---|---|
| No secrets in frontend; .env ignored; git-history scan | Planned |  |
| Server-side validation + body limits | Planned |  |
| XSS encoding, CSRF where cookies authenticate | Planned |  |
| Minimal API responses | Planned |  |
| SSRF (N/A unless server fetches user URLs; address check will go server-side) | Planned |  |
| File uploads (N/A unless signature/ID uploads added; signatures stored as server-generated PDFs) | Planned |  |
| HTTPS + redirects, security headers, CORS allowlist | Planned |  |
| Rate limits + CAPTCHA on public forms | Planned |  |
| Debug off, no source maps, no exposed .env/.git | Planned |  |
| Certificate chain check (March 2027 CA rule) | Planned |  |
| Payments | N/A: no payments in this version |  |
| AI features (N/A: none) | Planned |  |
| Dependency patching, audit log, alerts, no-loop triggers | Planned |  |

## Phase 4 States/UX

| Item | Status | Proof |
|---|---|---|
| Ten state components (empty, loading, error, offline, slow, no results, denied, session expired, validation, success) | Planned |  |
| Forms: labels above, blur validation, no double submit, confirm destructive | Planned |  |
| Buttons: one primary, idle/spinner/tick, disabled explains why | Planned |  |
| Navigation: mobile menu, current page, no dead links | Planned |  |
| Shortlisted extras (dark mode etc.) once you approve | Planned |  |

## Phase 5 Design

| Item | Status | Proof |
|---|---|---|
| v4 departure board on home, admin, investor login | Planned |  |
| Tokens, type scale, motion, reduced-motion | Planned |  |
| WCAG 2.2 AA, no sideways scroll, svh, safe areas | Planned |  |

## Phase 6 SEO

| Item | Status | Proof |
|---|---|---|
| Titles/meta/canonical/OG/favicons/structured data | Planned |  |
| sitemap.xml, robots.txt, llms.txt (optional) | Planned |  |
| 404/500, redirects, own domain | Planned |  |
| Images, bundles, console clean, Lighthouse 90+ (real scores) | Planned |  |
| Search Console / Bing / analytics steps for you | Planned |  |

## Phase 7 Legal

| Item | Status | Proof |
|---|---|---|
| Privacy, terms, cookie policy (drafts) | Planned |  |
| Refund policy (N/A unless you sell) | Planned |  |
| Cookie banner only if non-essential cookies | Planned |  |
| Consent on forms; marketing unsubscribe | Planned |  |
| Age rules (needs your answer) | Planned |  |
| Real business/contact details, copyright year, footer links | Planned |  |
| Font/image/icon/code licences list | Planned |  |
| Entity-name and trademark questions flagged for you | Planned |  |

## Phase 8 Ops

| Item | Status | Proof |
|---|---|---|
| Unit/regression/smoke + e2e (sign up, sign in, reset, main action, delete) | Planned |  |
| Protection tests (A cannot read B, non-admin blocked, rate limits, forged requests) | Planned |  |
| Cross-browser/device/slow network; k6 on staging | Planned |  |
| Staging, error tracking, logs, uptime, alerts, spend caps | Planned |  |
| Retries with backoff, circuit breaker, background queue | Planned |  |
| Health check, error boundaries, feature switches | Planned |  |
| Branch protection, previews, changelog | Planned |  |
| SPF/DKIM/DMARC records for you | Planned |  |
| Recovery rehearsal timed | Planned |  |
| README: setup, env, deploy, rollback, restore | Planned |  |
| Final audit + report | Planned |  |

---
## Update: all phases built (frontend tested, backend written and tested later)

| Item | Status | Proof / what is needed |
|---|---|---|
| Phase 0 docs | Done | `docs/` |
| Phase 1 database | Done | `tests/db.test.mjs`, 52 passing |
| Phase 2 sign-in functions | Written, **not run live** | `supabase/functions/*`, esbuild syntax check passes; needs a Supabase project |
| Phase 3 security headers, RLS, rate limits | Done in code | `_headers`, `0002_security.sql`; headers verified by serving pages with them in `tests/e2e` (no CSP errors) |
| Phase 4 UI states, forms, offline, expired session | Done | `tests/e2e/run.py` |
| Phase 4 print-friendly NDA/SAFE | Needs me | Not done; small follow-up |
| Phase 5 design (home, login, admin) | Done | screenshots reviewed; 375/768/1360 px no sideways scroll |
| Phase 6 SEO | Done | robots, sitemap, llms.txt, manifest, icons, canonical + OG. Lighthouse NOT measured |
| Phase 7 legal drafts | Needs me | Privacy, Terms, Cookies are drafts: lawyer review; entity name, address, retention, trademark are TODOs |
| Phase 8 tests/CI/README | Done (CI untested until pushed) | `.github/workflows/ci.yml` |
| Portal on real database | Needs me / next | After setup; `live.js` ready |
| Yashwanth admin email | Needs me | `supabase/admin_seed.sql` |
| Domain DNS, SPF/DKIM/DMARC, Supabase, Cloudflare, Resend | Needs me | `docs/SETUP_STEPS.md` |
| Real backup restore test | Needs me | after Supabase is live |

## Open choices (home page)
- The Entertain card and the visible "Book a pod" link are still the choices from the sketch. "Book a pod" links to the waitlist because booking isn't live.
- The pod's own printed screen in two stills still reads "Book a pod at tolpods.com". That text is inside the 3D model.
- Every line in [square brackets] on the home page is a suggestion, not a fact. Replace it with the real answer or delete it before launch.
