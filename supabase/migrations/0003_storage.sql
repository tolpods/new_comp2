-- Private bucket for signed NDA/SAFE PDFs. Supabase only (the storage schema does not exist in the local test database).
do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('signed-docs', 'signed-docs', false, 3000000, array['application/pdf']) on conflict (id) do nothing;
    -- no policies on storage.objects for this bucket: browsers can never read or write it; only Edge Functions (service role) can.
  end if;
end $$;
