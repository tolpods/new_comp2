# Rollback and backup plan

**Bad migration.** (1) Stop: do not deploy the site change that needs it. (2) In Supabase take a manual backup (Database → Backups → Create). (3) Run the matching file in `supabase/rollback/` (0002 only removes rules and functions and keeps all data; 0001 deletes tables and needs your approval). (4) Re-run the previous migration. Always test a new migration on `tolpods-staging` first.

**Bad site deploy.** Cloudflare Pages → Deployments → pick the last good one → **Rollback to this deployment** (about one minute).

**Data loss.** Production is on Pro with daily backups: Database → Backups → Restore. Staging and dev can be rebuilt from the migrations.

**Rehearsal result (local, automated):** `tests/db.test.mjs` dumps the full database, restores it into a clean instance and compares row counts: dump 0.7 s, restore 0.5 s on the test data. **Still to do by you before launch:** one real restore of a Supabase backup into `tolpods-staging`, timed (Needs me, in the Phase 8 checklist).

**Account purge.** `purge_deleted_accounts()` anonymises accounts 30 days after deletion; signed NDA/SAFE PDFs are kept for the legal retention period (TODO: your lawyer sets it).
