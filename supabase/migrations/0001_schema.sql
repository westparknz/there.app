-- THERE — core schema
-- Run via the Supabase SQL editor, or `supabase db push` if you have the
-- Supabase CLI + Docker set up locally. See README.md for setup.

create type public.performer_type as enum (
  'individual', 'band', 'comedian', 'theatre_company', 'production', 'other'
);

create type public.event_category as enum ('comedy', 'music', 'theatre');

create type public.event_status as enum (
  'scheduled', 'completed', 'cancelled', 'postponed'
);

create type public.event_source_type as enum (
  'official_import', 'venue_supplied', 'performer_supplied',
  'community_requested', 'admin_created'
);

create type public.saved_event_status as enum ('saved', 'going');

create type public.event_request_status as enum (
  'pending', 'approved', 'rejected', 'duplicate'
);

-- profiles ---------------------------------------------------------------
-- One row per auth.users row. Created during onboarding (not by a trigger)
-- so the user can choose their own username before the row exists.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null,
  display_name text not null,
  bio text,
  avatar_url text,
  city text not null default 'Auckland',
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[a-z0-9_]{3,30}$')
);

-- Prevents a user from granting themselves admin through their own
-- `update profiles` privilege — only the service role may flip this flag.
create or replace function public.prevent_is_admin_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_admin is distinct from old.is_admin and auth.role() <> 'service_role' then
    new.is_admin = old.is_admin;
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_admin_escalation
before update on public.profiles
for each row execute function public.prevent_is_admin_self_escalation();

-- follows ------------------------------------------------------------------
create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint no_self_follow check (follower_id <> following_id)
);

create index follows_following_id_idx on public.follows (following_id);

-- performers -----------------------------------------------------------
create table public.performers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  bio text,
  image_url text,
  performer_type public.performer_type not null,
  primary_category public.event_category not null,
  created_at timestamptz not null default now()
);

-- venues -----------------------------------------------------------------
create table public.venues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  description text,
  address text,
  city text not null default 'Auckland',
  country text not null default 'New Zealand',
  image_url text,
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now()
);

-- event_series -------------------------------------------------------------
-- The show/tour/production concept, e.g. "Fred again.. — Auckland 2026".
create table public.event_series (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null,
  description text,
  poster_url text,
  category public.event_category not null,
  performer_id uuid references public.performers (id) on delete set null,
  created_at timestamptz not null default now()
);

create index event_series_performer_id_idx on public.event_series (performer_id);

-- event_occurrences ------------------------------------------------------
-- The specific date/venue instance someone actually attends. A three-night
-- run of the same tour is three rows here, one event_series.
create table public.event_occurrences (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  event_series_id uuid not null references public.event_series (id) on delete cascade,
  venue_id uuid not null references public.venues (id) on delete restrict,
  start_datetime timestamptz not null,
  end_datetime timestamptz,
  city text not null default 'Auckland',
  ticket_url text,
  status public.event_status not null default 'scheduled',
  source_type public.event_source_type not null default 'admin_created',
  -- FK added below, once event_requests exists (the two tables reference
  -- each other: a request creates an occurrence, an occurrence can cite
  -- the request that spawned it).
  community_request_id uuid,
  created_at timestamptz not null default now()
);

create index event_occurrences_series_id_idx on public.event_occurrences (event_series_id);
create index event_occurrences_venue_id_idx on public.event_occurrences (venue_id);
create index event_occurrences_start_datetime_idx on public.event_occurrences (start_datetime);

-- event_requests -----------------------------------------------------------
create table public.event_requests (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid not null references public.profiles (id) on delete cascade,
  event_title text not null,
  performer_name text,
  venue_name text,
  category public.event_category not null,
  city text not null default 'Auckland',
  event_date date,
  event_time time,
  event_url text,
  notes text,
  status public.event_request_status not null default 'pending',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_event_occurrence_id uuid references public.event_occurrences (id) on delete set null,
  created_at timestamptz not null default now()
);

create index event_requests_status_idx on public.event_requests (status);

alter table public.event_occurrences
  add constraint event_occurrences_community_request_id_fkey
  foreign key (community_request_id) references public.event_requests (id) on delete set null;

-- attendance -----------------------------------------------------------
-- "I was THERE". attended=false rows are not currently produced by the app
-- (no UI removes attendance without deleting the row) but the column is
-- kept per the brief's schema so a future "un-attend" can be a soft update.
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_occurrence_id uuid not null references public.event_occurrences (id) on delete cascade,
  attended boolean not null default true,
  rating numeric(2, 1),
  review text,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, event_occurrence_id),
  constraint rating_half_star_increments check (
    rating is null or (rating >= 0.5 and rating <= 5 and (rating * 2) = floor(rating * 2))
  )
);

create index attendance_event_occurrence_id_idx on public.attendance (event_occurrence_id);
create index attendance_user_id_idx on public.attendance (user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger attendance_set_updated_at
before update on public.attendance
for each row execute function public.set_updated_at();

-- saved_events -------------------------------------------------------------
create table public.saved_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_occurrence_id uuid not null references public.event_occurrences (id) on delete cascade,
  status public.saved_event_status not null default 'saved',
  created_at timestamptz not null default now(),
  unique (user_id, event_occurrence_id)
);

create index saved_events_user_id_idx on public.saved_events (user_id);
create index saved_events_event_occurrence_id_idx on public.saved_events (event_occurrence_id);

-- analytics_events -----------------------------------------------------
-- Deliberately minimal. See src/lib/analytics/track.ts.
create table public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  event_name text not null,
  properties jsonb,
  created_at timestamptz not null default now()
);

create index analytics_events_event_name_idx on public.analytics_events (event_name);

-- user_venue_visits --------------------------------------------------------
-- Venue Passport source. `security_invoker` means the view is subject to
-- the querying user's own RLS on `attendance`/`event_occurrences`/`venues`,
-- not the view owner's — required for the privacy rules below to hold.
create view public.user_venue_visits
with (security_invoker = true) as
select
  a.user_id,
  v.id as venue_id,
  count(*)::int as visit_count,
  min(eo.start_datetime) as first_visit,
  max(eo.start_datetime) as last_visit
from public.attendance a
join public.event_occurrences eo on eo.id = a.event_occurrence_id
join public.venues v on v.id = eo.venue_id
where a.attended = true
group by a.user_id, v.id;

grant select on public.user_venue_visits to anon, authenticated;
