-- THERE — profile picture storage
--
-- Onboarding needs somewhere to put an uploaded profile picture before the
-- `profiles` row even exists (the file goes up first, its public URL is
-- then submitted as `avatar_url` when the profile is created). A public
-- bucket, keyed by folder-per-user like `event-media`, is enough — no new
-- table needed since `profiles.avatar_url` already just stores a URL.

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "Anyone can view avatar files"
on storage.objects for select
using (bucket_id = 'avatars');

create policy "Authenticated users can upload avatars to their own folder"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can replace files in their own avatar folder"
on storage.objects for update
to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users can delete their own avatar files"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);
