# APP_FLOW: pages and journeys

## Public
- `/` Home: hero + small floating pod, features, how to book, airports (PHX, LAS: coming soon), waitlist, contact. Nav: Investors, Admin, Book a pod, Join waitlist.
  - Waitlist form: name + email → (new) database row, success message, duplicate email handled quietly.
  - Contact form: name + email + message → (new) row + email to the NOTIFY_TO address.
  - "Book a pod": hidden for now (booking requests exist in the backend behind a switch, default off). Public calls to action are "Join waitlist" and the contact form.
- `/explorer.html` 3D explorer (unchanged). Return link to home or investor deck.
- 404 / 500 pages (new). Privacy, Terms, Cookies pages (new, drafts).

## Investor (`/investors/`)
1. **Login**: 7-character invitation code → email code (6 digits) → signed in.
2. Register details (name, address with verification) → **NDA** (read, type/draw signature, PDF) → **deck** (20 slides + appendix, voiceover optional) → choose an option / other / not interested → thank-you → optional survey → portal (documents, questions, SAFE signing when chosen).
3. Failure paths: wrong/expired/used code, revoked invite, too many tries (rate limited), expired session (work saved, return to same step), email not arriving (resend after 30 s).

## Admin (`/investors/admin.html`)
Sign in: email → code → **second factor (new, required)** → dashboard: investors table and status counts, invites (create, send, revoke), NDA/SAFE status, tickets, admins list, settings (calendar links, support email), audit log.
Failure paths: not an admin (same message as unknown email), lost second factor (recovery via another owner), session timeout.
