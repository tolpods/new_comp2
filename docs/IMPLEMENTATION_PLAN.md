# IMPLEMENTATION_PLAN (each phase: build + tests, commit on a branch, short report, wait for your OK)

0. **Plan** (this folder). Questions answered, approach approved.
1. **Database**: Supabase projects (dev/staging/prod), versioned migrations for the schema, RLS policies per operation, dev-only seed, `api.js` rewritten to call Supabase, waitlist/contact/booking tables wired, backup + restore test, rollback plan.
2. **Auth**: invite code gate (Edge Function), email one-time code, sessions, admin 2FA (TOTP, required), sign out everywhere, account page (export + delete), IDOR tests.
3. **Security**: headers (via Cloudflare Pages `_headers`), CSP, CORS, rate limits, server-side validation, secret scan of history, private storage for PDFs, audit log, dependency patching.
4. **States and interactions**: ten reusable states (empty, loading skeleton, error, offline, slow, no results, denied, expired session, validation, success), form and button rules, nav fixes.
5. **Design**: apply the v4 "departure board" to home, admin and investor login only; accessibility pass.
6. **SEO and performance**: titles, meta, OG image, sitemap, robots, 404/500, Lighthouse (real scores).
7. **Legal and trust**: privacy, terms, cookies (drafts for a lawyer), consent on forms, cookie banner only if non-essential cookies are used.
8. **Tests, ops, launch**: Playwright e2e + protection tests, CI, health check, error tracking, README, SPF/DKIM/DMARC records, final security audit (with your approval for any extra tool).

**Deliverables:** new repo zip named *complete v3*, `CHECKLIST.md`, `.env.example` (names only).
