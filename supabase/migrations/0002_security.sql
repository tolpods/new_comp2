-- Tolpods v3, migration 0002: grants, row-level security, helper and public functions, audit triggers.

-- ---------- 0. start from zero privileges ----------
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from public, anon, authenticated;
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

-- ---------- 1. helpers (security definer, fixed search_path) ----------
-- Admin rights need a linked admin row AND a second-factor session (aal2).
create function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;
create function public.is_owner() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (select 1 from public.admins a where a.user_id = auth.uid() and a.role = 'owner');
$$;
create function public.my_investor_id() returns uuid language sql stable security definer set search_path = public as $$
  select i.id from public.investors i where i.user_id = auth.uid() and i.deleted_at is null;
$$;
create function public.client_key() returns text language plpgsql stable set search_path = public as $$
declare h json;
begin
  begin h := current_setting('request.headers', true)::json; exception when others then h := null; end;
  return coalesce(nullif(trim(split_part(coalesce(h ->> 'cf-connecting-ip', h ->> 'x-forwarded-for', ''), ',', 1)), ''), 'unknown');
end $$;
create function public.rate_limit(p_bucket text, p_key text, p_max int, p_window_s int) returns void
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.rate_limits where at < now() - interval '1 day';
  select count(*) into n from public.rate_limits where bucket = p_bucket and key = p_key and at > now() - make_interval(secs => p_window_s);
  if n >= p_max then raise exception 'rate_limited' using errcode = 'P0429'; end if;
  insert into public.rate_limits (bucket, key) values (p_bucket, p_key);
end $$;
create function public.write_audit(p_action text, p_detail text) returns void language plpgsql security definer set search_path = public as $$
declare a public.admins;
begin
  select * into a from public.admins where user_id = auth.uid();
  insert into public.audit_log (actor_id, actor_email, action, detail) values (auth.uid(), a.email, p_action, left(p_detail, 500));
end $$;

-- ---------- 2. row-level security on EVERY table ----------
alter table public.admins          enable row level security;
alter table public.invites         enable row level security;
alter table public.investors       enable row level security;
alter table public.ndas            enable row level security;
alter table public.choices         enable row level security;
alter table public.safes           enable row level security;
alter table public.survey_answers  enable row level security;
alter table public.events          enable row level security;
alter table public.tickets         enable row level security;
alter table public.ticket_messages enable row level security;
alter table public.waitlist        enable row level security;
alter table public.contact_messages enable row level security;
alter table public.airports        enable row level security;
alter table public.pods            enable row level security;
alter table public.bookings        enable row level security;
alter table public.settings        enable row level security;
alter table public.audit_log       enable row level security;
alter table public.rate_limits     enable row level security;
-- rate_limits: no policy and no grant = nobody but security-definer functions.

-- admins
grant select, insert, update, delete on public.admins to authenticated;
create policy admins_read   on public.admins for select to authenticated using (public.is_admin());
create policy admins_insert on public.admins for insert to authenticated with check (public.is_owner());
create policy admins_update on public.admins for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy admins_delete on public.admins for delete to authenticated using (public.is_owner());

-- invites (codes are looked up only by a server function, never by the browser)
grant select, insert, update on public.invites to authenticated;
create policy invites_admin_read   on public.invites for select to authenticated using (public.is_admin());
create policy invites_admin_insert on public.invites for insert to authenticated with check (public.is_admin());
create policy invites_admin_update on public.invites for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- investors: read own; edit only name + profile; creation and status changes run on the server
grant select on public.investors to authenticated;
grant update (name, profile) on public.investors to authenticated;
create policy investors_read_own   on public.investors for select to authenticated using ((user_id = auth.uid() and deleted_at is null) or public.is_admin());
create policy investors_update_own on public.investors for update to authenticated using (user_id = auth.uid() and deleted_at is null) with check (user_id = auth.uid());

-- ndas, safes: investor reads own; created by the server (PDF + hash + IP), so no insert grant
grant select on public.ndas, public.safes to authenticated;
create policy ndas_read  on public.ndas  for select to authenticated using (investor_id = public.my_investor_id() or public.is_admin());
create policy safes_read on public.safes for select to authenticated using (investor_id = public.my_investor_id() or public.is_admin());

-- choices, survey
grant select on public.choices, public.survey_answers to authenticated;
grant insert (investor_id, kind, option_key, amount, pct, feedback) on public.choices to authenticated;
grant insert (investor_id, answers) on public.survey_answers to authenticated;
create policy choices_read   on public.choices for select to authenticated using (investor_id = public.my_investor_id() or public.is_admin());
create policy choices_insert on public.choices for insert to authenticated with check (investor_id = public.my_investor_id());
create policy survey_read    on public.survey_answers for select to authenticated using (investor_id = public.my_investor_id() or public.is_admin());
create policy survey_insert  on public.survey_answers for insert to authenticated with check (investor_id = public.my_investor_id());

-- events: investors can only write their own; only admins read
grant select on public.events to authenticated;
grant insert (investor_id, type, detail) on public.events to authenticated;
create policy events_read   on public.events for select to authenticated using (public.is_admin());
create policy events_insert on public.events for insert to authenticated with check (investor_id = public.my_investor_id());

-- tickets
grant select on public.tickets, public.ticket_messages to authenticated;
grant insert (investor_id, name, email, kind) on public.tickets to authenticated;
grant insert (ticket_id, author_kind, body) on public.ticket_messages to authenticated;
create policy tickets_read   on public.tickets for select to authenticated using (investor_id = public.my_investor_id() or public.is_admin());
create policy tickets_insert on public.tickets for insert to authenticated with check (investor_id = public.my_investor_id());
create policy tmsg_read      on public.ticket_messages for select to authenticated using (exists (select 1 from public.tickets t where t.id = ticket_id));
create policy tmsg_insert_inv on public.ticket_messages for insert to authenticated with check (author_kind = 'investor' and exists (select 1 from public.tickets t where t.id = ticket_id and t.investor_id = public.my_investor_id()));
create policy tmsg_insert_adm on public.ticket_messages for insert to authenticated with check (author_kind = 'admin' and public.is_admin());

-- public-site tables: written only through the functions below
grant select on public.waitlist to authenticated;
grant select, update (handled) on public.contact_messages to authenticated;
create policy waitlist_read on public.waitlist for select to authenticated using (public.is_admin());
create policy contact_read  on public.contact_messages for select to authenticated using (public.is_admin());
create policy contact_upd   on public.contact_messages for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- airports / pods: public read, admin write
grant select on public.airports, public.pods to anon, authenticated;
grant insert, update, delete on public.airports, public.pods to authenticated;
create policy airports_read  on public.airports for select to anon, authenticated using (true);
create policy airports_write on public.airports for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy pods_read      on public.pods for select to anon, authenticated using (active);
create policy pods_write     on public.pods for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- bookings: read own; created and cancelled through functions
grant select on public.bookings to authenticated;
create policy bookings_read on public.bookings for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- settings: public rows are readable by everyone; the rest and all writes are admin only
grant select on public.settings to anon, authenticated;
grant insert, update, delete on public.settings to authenticated;
create policy settings_read  on public.settings for select to anon, authenticated using (is_public or public.is_admin());
create policy settings_write on public.settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- audit log: admins read; nobody inserts directly; nobody edits or deletes (trigger below, even for the service role)
grant select on public.audit_log to authenticated;
create policy audit_read on public.audit_log for select to authenticated using (public.is_admin());
create function public.audit_immutable() returns trigger language plpgsql as $$ begin raise exception 'audit_log is append-only'; end $$;
create trigger audit_no_change before update or delete on public.audit_log for each row execute function public.audit_immutable();

-- ---------- 3. audit triggers (record who and what, never the data itself) ----------
create function public.audit_row() returns trigger language plpgsql security definer set search_path = public as $$
declare k text;
begin
  k := coalesce(to_jsonb(new) ->> 'id', to_jsonb(old) ->> 'id', to_jsonb(new) ->> 'key', to_jsonb(old) ->> 'key');
  perform public.write_audit(tg_table_name || '.' || lower(tg_op), k);
  return coalesce(new, old);
end $$;
create trigger audit_admins   after insert or update or delete on public.admins   for each row execute function public.audit_row();
create trigger audit_invites  after insert or update or delete on public.invites  for each row execute function public.audit_row();
create trigger audit_settings after insert or update or delete on public.settings for each row execute function public.audit_row();

-- ---------- 4. public functions (the only way anonymous visitors write) ----------
create function public.join_waitlist(p_name text, p_email text, p_age_ok boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(coalesce(p_email, ''))); n text := trim(coalesce(p_name, ''));
begin
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(e) > 254 then raise exception 'invalid_email' using errcode = '22023'; end if;
  if length(n) < 1 or length(n) > 120 then raise exception 'invalid_name' using errcode = '22023'; end if;
  if p_age_ok is not true then raise exception 'age_required' using errcode = '22023'; end if;
  perform public.rate_limit('waitlist_ip', public.client_key(), 10, 600);
  perform public.rate_limit('waitlist_email', e, 3, 3600);
  insert into public.waitlist (name, email, age_confirmed) values (n, e, true) on conflict do nothing;
  return jsonb_build_object('ok', true);          -- same answer for new and existing addresses
end $$;
create function public.send_contact(p_name text, p_email text, p_message text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(coalesce(p_email, ''))); n text := trim(coalesce(p_name, '')); m text := trim(coalesce(p_message, ''));
begin
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(e) > 254 then raise exception 'invalid_email' using errcode = '22023'; end if;
  if length(n) < 1 or length(n) > 120 then raise exception 'invalid_name' using errcode = '22023'; end if;
  if length(m) < 1 or length(m) > 4000 then raise exception 'invalid_message' using errcode = '22023'; end if;
  perform public.rate_limit('contact_ip', public.client_key(), 5, 600);
  perform public.rate_limit('contact_email', e, 3, 3600);
  insert into public.contact_messages (name, email, message) values (n, e, m);
  return jsonb_build_object('ok', true);
end $$;
grant execute on function public.join_waitlist(text, text, boolean) to anon, authenticated;
grant execute on function public.send_contact(text, text, text)    to anon, authenticated;

-- booking requests (needs a signed-in user; closed until settings.booking_enabled = true)
create function public.request_booking(p_pod uuid, p_start timestamptz, p_end timestamptz) returns uuid
language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'not_signed_in' using errcode = '28000'; end if;
  if coalesce((select (value)::text = 'true' from public.settings where key = 'booking_enabled'), false) is not true then
    raise exception 'booking_closed' using errcode = 'P0403'; end if;
  if p_start <= now() then raise exception 'start_in_past' using errcode = '22023'; end if;
  if not exists (select 1 from public.pods where id = p_pod and active) then raise exception 'unknown_pod' using errcode = '22023'; end if;
  perform public.rate_limit('booking_user', auth.uid()::text, 20, 3600);
  begin
    insert into public.bookings (user_id, pod_id, starts_at, ends_at) values (auth.uid(), p_pod, p_start, p_end) returning bookings.id into new_id;
  exception when exclusion_violation then raise exception 'slot_taken' using errcode = 'P0409';
            when check_violation then raise exception 'invalid_slot' using errcode = '22023'; end;
  return new_id;
end $$;
create function public.cancel_booking(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  update public.bookings set status = 'cancelled' where id = p_id and user_id = auth.uid();
  if not found then raise exception 'not_found' using errcode = 'P0404'; end if;
end $$;
grant execute on function public.request_booking(uuid, timestamptz, timestamptz) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;

-- admin status changes (kept out of table grants so investors can never touch status columns)
create function public.admin_set_investor_status(p_id uuid, p_status text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.investors set status = p_status where id = p_id;
  perform public.write_audit('investor.status', p_id::text || ' -> ' || p_status);
end $$;
create function public.admin_set_safe_status(p_id uuid, p_status text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.safes set status = p_status where id = p_id;
  perform public.write_audit('safe.status', p_id::text || ' -> ' || p_status);
end $$;
create function public.admin_set_ticket_status(p_id uuid, p_status text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.tickets set status = p_status where id = p_id;
  perform public.write_audit('ticket.status', p_id::text || ' -> ' || p_status);
end $$;
grant execute on function public.admin_set_investor_status(uuid, text), public.admin_set_safe_status(uuid, text), public.admin_set_ticket_status(uuid, text) to authenticated;
grant execute on function public.is_admin(), public.is_owner(), public.my_investor_id() to authenticated;

-- soft delete purge: after 30 days an account is anonymised (signed NDA/SAFE records stay for the legal retention period)
create function public.purge_deleted_accounts() returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.investors set email = 'deleted+' || id::text || '@invalid.example', name = null, profile = '{}'::jsonb
   where deleted_at < now() - interval '30 days' and email not like 'deleted+%';
  get diagnostics n = row_count;
  return n;
end $$;
-- not granted to any API role: run it from a scheduled job with the service role.
