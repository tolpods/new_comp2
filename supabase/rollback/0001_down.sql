-- Undo migration 0001. DESTRUCTIVE: drops every Tolpods table and its data. Take a backup first. Needs explicit approval.
drop table if exists public.rate_limits, public.audit_log, public.settings, public.bookings, public.pods, public.airports,
  public.contact_messages, public.waitlist, public.ticket_messages, public.tickets, public.events, public.survey_answers,
  public.safes, public.choices, public.ndas, public.investors, public.invites, public.admins cascade;
