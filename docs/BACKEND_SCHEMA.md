# BACKEND_SCHEMA (Postgres, proposed)

All times `timestamptz` (UTC). All ids `uuid` default `gen_random_uuid()`. **RLS on every table.** Browser (role `authenticated`) never gets service keys.

| Table | Key fields | Who reads / writes |
|---|---|---|
| `admins` | user_id (FK auth.users), name, email unique, role (owner/staff), mfa_required | Read: admins. Write: owners only. |
| `invites` | code unique (7 chars), name, email, note, status (invited/revoked/used), created_by, created_at, used_at | Admins only. Code lookup runs in an Edge Function (rate limited), never a public SELECT. |
| `investors` | user_id unique FK, email unique, name, profile jsonb (encrypted fields), status, created_at | Investor: own row. Admin: all. |
| `ndas` | investor_id FK, signed_at, signer_name, signature_path, pdf_path (private storage), sha256, ip, user_agent, version | Investor: own, insert once. Admin: read. |
| `choices` | investor_id FK, kind (opt/other/none), option_key, amount, pct, feedback | Investor: own insert. Admin: read. |
| `safes` | investor_id FK, stage, amount, version, accredited bool, signed_at, pdf_path, sha256, status | Investor: own. Admin: read + update status. |
| `survey_answers` | investor_id FK, answers jsonb | Investor: own. Admin: read. |
| `events` | investor_id FK, type, detail, at | Insert: own. Admin: read. Index (investor_id, at). |
| `tickets`, `ticket_messages` | investor_id or email, kind, status, body | Owner of ticket and admins. |
| `waitlist` | email unique (lower), name, source, consent_at, created_at | Insert via Edge Function (rate limit + CAPTCHA). Admin read. |
| `contact_messages` | name, email, message, created_at, handled | Insert via Edge Function. Admin read. |
| `airports` | code (PHX, LAS), name, status | Public read. Admin write. |
| `bookings` (built, UI hidden; requests only, no payment) | id, user_id or email, airport_code, pod_id, starts_at, ends_at (30-min slots), status, price_cents (server-set) | Customer: own. Admin: all. Exclusion constraint on (pod_id, tstzrange) to prevent double booking. |
| `audit_log` | at, actor, action, detail (no secrets) | Insert by server only. Admin read. Append-only. |
| `settings` | key, value jsonb | Admin write. Public subset via a view. |

**Constraints.** Unique on lower(email) in waitlist/investors/admins; check constraints on status enums; FKs `on delete restrict` except events/messages (cascade). **Indexes** on every FK and on (status, created_at) for the admin lists. **Retention.** Account deletion removes profile, events and messages; signed NDA/SAFE PDFs are legal records and are kept for the period your lawyer sets (TODO: confirm).
