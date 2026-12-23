# SETUP_STEPS: what only you can do (click by click)

Rule: **never paste a secret into chat.** Keep keys in a password manager. The only two values that go into the website files are the Supabase *Project URL* and *anon public key* (they are public by design).

## Step 1. New GitHub repo
1. github.com → **+** (top right) → **New repository**. Name `tolpods`, **Private**, no README/licence. Create.
2. Unzip `tolpods-complete-v3.zip` on your computer. In the repo click **uploading an existing file**, drag the folders in (the web uploader allows 100 files per batch, so upload in several batches: `assets/voice`, `assets/tex`, `assets/lightmaps`, then the rest) and **Commit changes**. Do not upload `tests/node_modules` (the zip does not contain it).
3. Settings → Branches → add a rule for `main`: require a pull request before merging. (Optional now, required before launch.)

## Step 2. Supabase (database + sign-in)
1. supabase.com → **Start your project** → sign in with GitHub.
2. Create an organisation (name: Tolpods). Create **three projects**: `tolpods-dev`, `tolpods-staging`, `tolpods-prod`. Region: **West US (or the nearest US region)**. For each, generate a strong **Database password** and save it in your password manager (you cannot see it again).
3. In **each** project: left menu **SQL Editor** → **New query**.
   - Paste the whole of `supabase/migrations/0001_schema.sql` → **Run**. You should see "Success".
   - New query → paste `0002_security.sql` → **Run**.
   - `dev` and `staging` only: new query → paste `supabase/seed.sql` → **Run** (sample pods and settings; never run it in prod).
   - For prod, run only this part of the seed by hand: the two airports and the settings rows (delete the `SAMPLE-` pods lines).
   - Later (Phase 2, after the first admins have signed in): run `supabase/admin_seed.sql` and add Yashwanth's real email.
4. **Table Editor**: check every table shows a green **RLS enabled** badge. (The tests prove this, but look once.)
5. **Project Settings → API**: copy **Project URL** and the **anon public** key into `js/public-config.js`. **Do not** copy the `service_role` key anywhere except your password manager.
6. **Authentication → Providers**: leave Email on; turn **off** "Confirm email" only in dev if you want faster testing; keep it on in staging and prod. Turn off every other provider (Google etc.) unless you want them.
7. **Backups (production only)**: Project Settings → **Add-ons / Billing** → upgrade `tolpods-prod` to **Pro** (check the current price on supabase.com/pricing; roughly $25/month) so daily backups exist. Then Database → **Backups**: confirm a backup appears the next day. Optional: Point-in-time recovery add-on.
8. **Spend cap**: Organization → Billing → keep the **Spend Cap** switch ON so nothing is billed beyond the plan without your say-so.

## Step 3. Cloudflare Pages (hosting + security headers)
1. cloudflare.com → create a free account → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → pick the `tolpods` repo.
2. Build settings: Framework **None**, build command **empty**, output directory **/** (leave blank or `/`). Save and Deploy. You get a `*.pages.dev` address to test on.
3. **Custom domain** (when ready): Pages project → **Custom domains** → add `tolpods.com` and `www`. If your DNS is already at Cloudflare it is automatic; otherwise either move the domain's nameservers to Cloudflare (easiest) or add the CNAME it shows. Lower the DNS TTL to 5 minutes a day before you switch.
4. In Pages → **Settings → Environment variables** nothing is needed yet.

## Step 4. Resend (email) and the DNS records
1. resend.com → sign up → **Domains** → **Add Domain** `tolpods.com` (region US East).
2. Resend shows DNS records (SPF `TXT`, DKIM `CNAME`/`TXT`). Add exactly those in your DNS provider (Cloudflare → DNS → Add record). Click **Verify** in Resend (can take up to an hour).
3. Add a DMARC record yourself: type `TXT`, name `_dmarc`, value `v=DMARC1; p=none; rua=mailto:hello@tolpods.com` (start with `p=none`, move to `quarantine` after two clean weeks).
4. **API Keys → Create** a key named `tolpods-prod` ("sending access" only). Copy it once into your password manager. In Phase 2 you will add it to Supabase as an **Edge Function secret** (Project → Edge Functions → Secrets), never to the site files.

## Step 5. Tell me when done
Reply "steps 1 to 3 done" (and the project URL if you like; the URL is not secret). Do not send keys. I will then connect the portal and admin sign-in (Phase 2).
