create policy "Surfers read own session photos, admins read all"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'session-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.has_role(auth.uid(), 'admin'))
  );

create policy "Surfers upload own session photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'session-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Surfers replace own session photos"
  on storage.objects for update to authenticated
  using (bucket_id = 'session-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'session-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Surfers delete own session photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'session-photos' and (storage.foldername(name))[1] = auth.uid()::text);