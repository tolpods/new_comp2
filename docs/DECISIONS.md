# DECISIONS (from your answers, 21 Dec)
1. Database and sign-in: **Supabase**. Daily backups need the paid plan (about $25/month, confirm current price); the free tier is fine for building and staging.
2. Hosting: **Cloudflare Pages** for the site files (free), GitHub stays the source repo.
3. Booking: backend for booking requests is built; **no public booking UI**. Public site: waitlist and contact only. Payments: N/A.
4. Email: **Resend** with your tolpods.com DNS records (SPF, DKIM, DMARC given in Phase 8).
