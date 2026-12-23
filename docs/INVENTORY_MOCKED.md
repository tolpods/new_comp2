# What is mocked, hard-coded or in localStorage today

| Where | What | Goes to |
|---|---|---|
| `investors/js/store.js` | the whole "database" in `localStorage` (`admins, invites, investors, tickets, outbox, otps, audit, settings`) | Postgres tables above |
| `investors/js/config.js` | admin seed emails, company legal name/address/signer, calendar links, support email | `admins`, `settings` tables (company text stays in config) |
| `api.js` `issueOtp/checkOtp` | one-time codes made and checked in the browser | Edge Function + hashed, expiring, rate-limited |
| `api.js` `startSession` | session = `sessionStorage` flag (forgeable in dev tools) | real auth session cookie/JWT |
| `api.js` `sendMail` + `ui.js` Dev mailbox | fake outbox | Resend via Edge Function; Dev mailbox removed in production |
| `api.js` `createDemoInvite`, `portal.js` Prototype helper box | demo codes | dev-only seed |
| `docs.js` + jsPDF | NDA/SAFE PDFs built in browser | server-side generation, private storage |
| `index.html` | `WAITLIST_ENDPOINT = ''` so waitlist and contact forms save nothing | `waitlist`, `contact_messages` |
| `index.html` | "Book a pod" just scrolls to the waitlist | `bookings` (requests only, UI hidden) |
| `voice.js` | voice/caption on-off in `localStorage` | stays (preference only, not personal data) |
