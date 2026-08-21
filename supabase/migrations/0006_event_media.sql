-- THERE — event media (photos & videos contributed from the night)
--
-- Every event page becomes a living record, not just a listing: attendees
-- can attach photos, videos, memories and reviews to the exact event they
-- happened at. Memories/reviews already live on `attendance`; this adds the
-- media half (photo/video), plus the storage bucket + policies to hold the
-- actual files, so the event page's content grid has something real to show.

create type public.event_media_type as enum ('photo', 'video');

create table public.event_media (
  id uuid primary key default gen_random_uuid(),
  event_occurrence_id uuid not null references public.event_occurrences (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  media_type public.event_media_type not null,
  storage_path text not null,
  caption text,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create index event_media_event_occurrence_id_idx on public.event_media (event_occurrence_id);
create index event_media_user_id_idx on public.event_media (user_id);

alter table public.event_media enable row level security;

create policy "Public event media is readable by anyone, private by owner"
on public.event_media for select
using (is_public = true or auth.uid() = user_id);

create policy "Users can add their own event media"
on public.event_media for insert
with check (auth.uid() = user_id);

create policy "Users can delete their own event media"
on public.event_media for delete
using (auth.uid() = user_id);

-- Storage bucket -----------------------------------------------------------
-- Public bucket (photos/videos are meant to be seen on the event page);
-- write access is restricted per-user via a folder-prefix check below.
-- Path convention enforced by the client: {user_id}/{event_occurrence_id}/{filename}
insert into storage.buckets (id, name, public)
values ('event-media', 'event-media', true)
on conflict (id) do nothing;

create policy "Anyone can view event media files"
on storage.objects for select
using (bucket_id = 'event-media');

create policy "Authenticated users can upload event media to their own folder"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'event-media'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can delete their own event media files"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'event-media'
  and (storage.foldername(name))[1] = auth.uid()::text
);
