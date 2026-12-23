# PRD: Tolpods site (Phase 0 draft, awaiting approval)

**Goal.** Take the finished Tolpods site (home page, 3D explorer, investor portal, admin) to a version that stores real data safely: investor records, NDAs and SAFEs, customer sign-ups and pod bookings, in a real database behind real authentication. Not deployed publicly yet; this goes to a new GitHub repo first.

**Users.**
1. *Visitors / future customers*: browse the home page and 3D explorer, join the waitlist, contact Tolpods, later book a pod.
2. *Investors* (by invitation): invitation code, register, sign NDA, review the deck, record an investing choice, sign a SAFE, ask questions.
3. *Admins* (Tolpods staff, currently KJ and Mahesh): invite and revoke investors, track NDA/SAFE status, answer tickets, edit settings.

**In scope (v3).**
- Database for: admins, investor invitations, investors, NDAs, choices and SAFEs, survey answers, view/click events, support tickets, audit log, waitlist, contact messages, pod booking *requests* (no payment). **Decision:** the booking-request backend is built and tested, but the public UI for it stays hidden behind a switch; the public site offers waitlist and contact only.
- Real authentication for investors (invite code + email code, as today) and admins (email code + required two-factor).
- Security, safe error and empty states, the v4 "departure board" design on the home page, admin and investor login only (investor deck and voiceover unchanged), legal drafts, SEO, tests, README, runbooks.

**Out of scope (unless you say otherwise).** Payments (N/A for now), pod hardware or inventory control, mobile app, rewriting the 3D explorer or the investor deck, changing any wording or numbers.

**Unchanged on purpose.** The pod render (`assets/hero.jpg`), the 3D explorer, the deck slides, the voiceovers and captions.
