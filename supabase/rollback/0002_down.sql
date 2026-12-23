-- Undo migration 0002 (policies, functions, triggers). Safe: does not delete data.
drop function if exists public.purge_deleted_accounts(), public.admin_set_ticket_status(uuid,text), public.admin_set_safe_status(uuid,text),
  public.admin_set_investor_status(uuid,text), public.cancel_booking(uuid), public.request_booking(uuid,timestamptz,timestamptz),
  public.send_contact(text,text,text), public.join_waitlist(text,text,boolean) cascade;
drop trigger if exists audit_admins on public.admins; drop trigger if exists audit_invites on public.invites; drop trigger if exists audit_settings on public.settings;
drop trigger if exists audit_no_change on public.audit_log;
drop function if exists public.audit_row(), public.audit_immutable(), public.write_audit(text,text), public.rate_limit(text,text,int,int),
  public.client_key(), public.my_investor_id(), public.is_owner(), public.is_admin() cascade;
-- policies go with `disable row level security` + dropping them; to be completely safe, leave RLS ENABLED (closed) rather than open:
-- every table keeps RLS on and has no policy => nobody but the service role can read it.
do $$ declare r record; begin for r in select schemaname, tablename, policyname from pg_policies where schemaname='public' loop
  execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename); end loop; end $$;
