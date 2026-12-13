-- Storage buckets and object policies. Guarded so the same migration runs on a
-- plain Postgres used by the local pgTAP harness (which has no storage schema).

do $$
begin
  if to_regclass('storage.buckets') is null then
    return;
  end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values
    ('public-media', 'public-media', true, 10485760,
      array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/avif']),
    ('private-documents', 'private-documents', false, 26214400,
      array['application/pdf', 'image/png', 'image/jpeg', 'image/webp']),
    ('cv-uploads', 'cv-uploads', false, 10485760,
      array['application/pdf', 'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
    ('submissions', 'submissions', false, 26214400,
      array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/png', 'image/jpeg', 'image/webp'])
  on conflict (id) do nothing;

  if to_regclass('storage.objects') is null then
    return;
  end if;

  execute 'drop policy if exists public_media_read on storage.objects';
  execute 'create policy public_media_read on storage.objects for select to anon, authenticated using (bucket_id = ''public-media'')';

  execute 'drop policy if exists public_media_write on storage.objects';
  execute 'create policy public_media_write on storage.objects for insert to authenticated with check (bucket_id = ''public-media'' and (public.is_super_admin() or public.has_role(''content_admin'')))';

  execute 'drop policy if exists public_media_update on storage.objects';
  execute 'create policy public_media_update on storage.objects for update to authenticated using (bucket_id = ''public-media'' and (public.is_super_admin() or public.has_role(''content_admin'')))';

  execute 'drop policy if exists private_documents_read on storage.objects';
  execute 'create policy private_documents_read on storage.objects for select to authenticated using ((bucket_id = ''cv-uploads'' and public.is_admin()) or (bucket_id = ''submissions'' and (public.is_super_admin() or public.has_role(''system_admin''))))';
end;
$$;
