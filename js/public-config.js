/* PUBLIC settings only. The anon key is designed to be public: what it can do is limited by the database's
   row-level security (see supabase/migrations). NEVER put the service_role key or any secret here.
   Fill these two values in from Supabase > Project Settings > API (see docs/SETUP_STEPS.md, step 2). */
export const SUPABASE_URL = '';        // e.g. https://abcdxyz.supabase.co
export const SUPABASE_ANON_KEY = '';   // the "anon public" key
