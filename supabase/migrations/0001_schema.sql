-- Tolpods v3, migration 0001: schema. All times are timestamptz (UTC).
-- Rollback: see docs/ROLLBACK.md (each migration has a matching down file in supabase/rollback/).
create extension if not exists btree_gist;

-- ---------- staff ----------
create table public.admins (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid unique references auth.users(id) on delete restrict,   -- linked at first sign-in
  email       text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  name        text not null check (length(name) between 1 and 120),
  role        text not null default 'staff' check (role in ('owner','staff')),
  created_at  timestamptz not null default now(),
  created_by  uuid references public.admins(id) on delete set null
);
create unique index admins_email_uq on public.admins (lower(email));

-- ---------- investor invitations and investors ----------
create table public.invites (
  id          uuid primary key default gen_random_uuid(),
  code        text not null check (code ~ '^[A-HJ-NP-Z2-9]{7}$'),   -- 7 chars, no 0/O/1/I
  name        text not null check (length(name) between 1 and 120),
  email       text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  note        text check (length(note) <= 500),
  status      text not null default 'invited' check (status in ('invited','used','revoked')),
  created_by  uuid references public.admins(id) on delete set null,
  created_at  timestamptz not null default now(),
  used_at     timestamptz
);
create unique index invites_code_uq on public.invites (code);
create index invites_status_created_idx on public.invites (status, created_at desc);
create index invites_email_idx on public.invites (lower(email));

create table public.investors (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null unique references auth.users(id) on delete restrict,
  invite_id   uuid references public.invites(id) on delete set null,
  email       text not null check (email = lower(email)),
  name        text check (length(name) <= 120),
  profile     jsonb not null default '{}'::jsonb check (pg_column_size(profile) < 20000),
  status      text not null default 'signedin' check (status in ('signedin','details','nda','reviewing','chose','safe_sent','safe_signed','declined')),
  created_at  timestamptz not null default now(),
  deleted_at  timestamptz
);
create unique index investors_email_uq on public.investors (lower(email));
create index investors_status_created_idx on public.investors (status, created_at desc);
create index investors_invite_idx on public.investors (invite_id);

create table public.ndas (
  id             uuid primary key default gen_random_uuid(),
  investor_id    uuid not null references public.investors(id) on delete restrict,
  version        text not null,
  signer_name    text not null check (length(signer_name) between 1 and 120),
  signature_path text,                 -- private storage object
  pdf_path       text not null,        -- private storage object
  sha256         text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  ip             inet,
  user_agent     text check (length(user_agent) <= 400),
  signed_at      timestamptz not null default now(),
  unique (investor_id, version)
);

create table public.choices (
  id          uuid primary key default gen_random_uuid(),
  investor_id uuid not null references public.investors(id) on delete restrict,
  kind        text not null check (kind in ('opt','other','none')),
  option_key  text check (length(option_key) <= 60),
  amount      numeric(14,2) check (amount >= 0),
  pct         numeric(7,4) check (pct >= 0 and pct <= 100),
  feedback    text check (length(feedback) <= 2000),
  created_at  timestamptz not null default now()
);
create index choices_investor_idx on public.choices (investor_id, created_at desc);

create table public.safes (
  id          uuid primary key default gen_random_uuid(),
  investor_id uuid not null references public.investors(id) on delete restrict,
  stage       text not null,
  amount      numeric(14,2) not null check (amount > 0),
  version     text not null,
  accredited  boolean not null,
  pdf_path    text not null,
  sha256      text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  status      text not null default 'signed' check (status in ('signed','countersigned','funded','void')),
  signed_at   timestamptz not null default now()
);
create index safes_investor_idx on public.safes (investor_id);
create index safes_status_idx on public.safes (status, signed_at desc);

create table public.survey_answers (
  id          uuid primary key default gen_random_uuid(),
  investor_id uuid not null unique references public.investors(id) on delete restrict,
  answers     jsonb not null check (pg_column_size(answers) < 20000),
  created_at  timestamptz not null default now()
);

create table public.events (
  id          bigint generated always as identity primary key,
  investor_id uuid not null references public.investors(id) on delete cascade,
  type        text not null check (length(type) between 1 and 40),
  detail      text check (length(detail) <= 200),
  at          timestamptz not null default now()
);
create index events_investor_at_idx on public.events (investor_id, at desc);

-- ---------- support ----------
create table public.tickets (
  id          uuid primary key default gen_random_uuid(),
  investor_id uuid references public.investors(id) on delete cascade,
  name        text not null check (length(name) between 1 and 120),
  email       text not null check (email = lower(email)),
  kind        text not null default 'help' check (kind in ('help','code','question')),
  status      text not null default 'open' check (status in ('open','answered','closed')),
  created_at  timestamptz not null default now()
);
create index tickets_investor_idx on public.tickets (investor_id);
create index tickets_status_idx on public.tickets (status, created_at desc);
create table public.ticket_messages (
  id          uuid primary key default gen_random_uuid(),
  ticket_id   uuid not null references public.tickets(id) on delete cascade,
  author_kind text not null check (author_kind in ('investor','admin')),
  body        text not null check (length(body) between 1 and 4000),
  created_at  timestamptz not null default now()
);
create index ticket_messages_ticket_idx on public.ticket_messages (ticket_id, created_at);

-- ---------- public site ----------
create table public.waitlist (
  id           uuid primary key default gen_random_uuid(),
  email        text not null check (email = lower(email) and length(email) <= 254),
  name         text not null check (length(name) between 1 and 120),
  source       text not null default 'home' check (length(source) <= 40),
  age_confirmed boolean not null check (age_confirmed),           -- 18+ confirmed
  consent_at   timestamptz not null default now(),
  created_at   timestamptz not null default now()
);
create unique index waitlist_email_uq on public.waitlist (lower(email));
create index waitlist_created_idx on public.waitlist (created_at desc);

create table public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(name) between 1 and 120),
  email       text not null check (email = lower(email) and length(email) <= 254),
  message     text not null check (length(message) between 1 and 4000),
  handled     boolean not null default false,
  created_at  timestamptz not null default now()
);
create index contact_created_idx on public.contact_messages (handled, created_at desc);

create table public.airports (
  code        text primary key check (code ~ '^[A-Z]{3}$'),
  name        text not null,
  status      text not null default 'coming_soon' check (status in ('coming_soon','open','closed'))
);
create table public.pods (
  id          uuid primary key default gen_random_uuid(),
  airport_code text not null references public.airports(code) on delete restrict,
  label       text not null,
  active      boolean not null default true,
  unique (airport_code, label)
);

-- Booking requests (backend only for now; UI hidden). 30-minute slots, no double booking.
create table public.bookings (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete restrict,
  pod_id      uuid not null references public.pods(id) on delete restrict,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  status      text not null default 'requested' check (status in ('requested','confirmed','cancelled')),
  price_cents integer check (price_cents >= 0),          -- set by the server only; no payments in v3
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at),
  check (extract(epoch from starts_at)::bigint % 1800 = 0 and extract(epoch from ends_at)::bigint % 1800 = 0),
  check (ends_at - starts_at <= interval '24 hours'),
  exclude using gist (pod_id with =, tstzrange(starts_at, ends_at) with &&) where (status <> 'cancelled')
);
create index bookings_user_idx on public.bookings (user_id, starts_at desc);
create index bookings_pod_idx on public.bookings (pod_id);

-- ---------- operations ----------
create table public.settings (
  key        text primary key check (length(key) <= 60),
  value      jsonb not null,
  is_public  boolean not null default false
);
create table public.audit_log (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  actor_id    uuid,
  actor_email text,
  action      text not null check (length(action) <= 80),
  detail      text check (length(detail) <= 500)       -- never passwords, codes or tokens
);
create index audit_at_idx on public.audit_log (at desc);
create table public.rate_limits (
  bucket text not null, key text not null, at timestamptz not null default now()
);
create index rate_limits_idx on public.rate_limits (bucket, key, at desc);
