-- Run ONCE per environment (staging, production) in the Supabase SQL editor, after your own accounts exist.
-- user_id is linked automatically the first time each person signs in (Phase 2).
insert into public.admins (email, name, role) values
  ('kj@tolpods.com',     'KJ',     'owner'),
  ('mahesh@tolpods.com', 'Mahesh', 'owner')
  -- TODO(Yashwanth): add his real work email and uncomment:
  -- , ('yashwanth@...',  'Yashwanth', 'owner')
on conflict do nothing;
