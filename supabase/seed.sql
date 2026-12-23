-- DEVELOPMENT / STAGING ONLY. Never run against production.
insert into public.airports (code, name, status) values
  ('PHX', 'Phoenix Sky Harbor Airport', 'coming_soon'),
  ('LAS', 'Las Vegas Airport', 'coming_soon') on conflict do nothing;
insert into public.pods (airport_code, label) values ('PHX', 'SAMPLE-PHX-01'), ('PHX', 'SAMPLE-PHX-02'), ('LAS', 'SAMPLE-LAS-01') on conflict do nothing;
insert into public.settings (key, value, is_public) values
  ('booking_enabled', 'false'::jsonb, true),
  ('support_email', '"investors@tolpods.com"'::jsonb, true) on conflict do nothing;
