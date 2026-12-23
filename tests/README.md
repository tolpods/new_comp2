# Tests
`npm i && npm test` runs 50+ database protection tests against the real migrations in an in-process Postgres (no accounts or network needed): row-level security on every table, A cannot read B, admins need two-factor, audit log is append-only, rate limits, double-booking prevention, constraints, and a backup/restore rehearsal.
