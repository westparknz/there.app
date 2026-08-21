-- THERE — social/lists expansion schema
--
-- Additive on top of 0001/0002. Two enum values are renamed to match the
-- brief's new language (saved -> interested, community_requested ->
-- community_submitted). Postgres can't rename an enum value or add-then-use
-- a new value in one transaction, so both are done via the standard
-- create-new-type -> backfill -> drop-old -> rename-new pattern, preserving
-- existing rows.

-- saved_events.status: saved -> interested -----------------------------
create type public.saved_event_status_new as enum ('interested', 'going');

alter table public.saved_events add column status_new public.saved_event_status_new;

update public.saved_events
set status_new = (case when status = 'saved' then 'interested' else 'going' end)::public.saved_event_status_new;

alter table public.saved_events alter column status_new set not null;
alter table public.saved_events alter column status_new set default 'interested';
alter table public.saved_events drop column status;
alter table public.saved_events rename column status_new to status;

drop type public.saved_event_status;
alter type public.saved_event_status_new rename to saved_event_status;

-- event_occurrences.source_type: add there_editorial, rename
-- community_requested -> community_submitted ---------------------------
create type public.event_source_type_new as enum (
  'official_import', 'venue_supplied', 'performer_supplied',
  'there_editorial', 'community_submitted', 'admin_created'
);

alter table public.event_occurrences add column source_type_new public.event_source_type_new;

update public.event_occurrences
set source_type_new = (case
  when source_type = 'community_requested' then 'community_submitted'
  else source_type::text
end)::public.event_source_type_new;

alter table public.event_occurrences alter column source_type_new set not null;
alter table public.event_occurrences alter column source_type_new set default 'admin_created';
alter table public.event_occurrences drop column source_type;
alter table public.event_occurrences rename column source_type_new to source_type;

drop type public.event_source_type;
alter type public.event_source_type_new rename to event_source_type;

-- Verification is independent of provenance: a community-submitted event
-- can later be fact-checked and marked officially verified.
create type public.verification_state as enum (
  'unverified', 'community_confirmed', 'officially_verified'
);

alter table public.event_occurrences
  add column verification_state public.verification_state not null default 'unverified';

-- Memory: a distinct, optional field from `review`. Reuses attendance's
-- existing `is_public` for visibility rather than a second privacy column.
alter table public.attendance add column favourite_memory text;

-- Historic events (predate THERE) don't require a ticket URL and are
-- approved straight to status='completed'.
alter table public.event_requests add column is_historic boolean not null default false;

-- request_supporters ------------------------------------------------------
-- "184 people requested this" / Join request. The submitter is auto-added
-- as the first supporter by submitEventRequestAction.
create table public.request_supporters (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.event_requests (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (request_id, user_id)
);

create index request_supporters_request_id_idx on public.request_supporters (request_id);

-- review_likes / review_comments ------------------------------------------
-- A "review" is an attendance row with review text — likes/comments attach
-- directly to attendance, there's no separate reviews table.
create table public.review_likes (
  id uuid primary key default gen_random_uuid(),
  attendance_id uuid not null references public.attendance (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (attendance_id, user_id)
);

create index review_likes_attendance_id_idx on public.review_likes (attendance_id);

create table public.review_comments (
  id uuid primary key default gen_random_uuid(),
  attendance_id uuid not null references public.attendance (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index review_comments_attendance_id_idx on public.review_comments (attendance_id);

-- lists --------------------------------------------------------------------
create type public.list_type as enum ('event', 'performer', 'venue');
create type public.list_visibility as enum ('public', 'private');

create table public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  slug text unique not null,
  description text,
  list_type public.list_type not null,
  visibility public.list_visibility not null default 'public',
  is_ranked boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index lists_user_id_idx on public.lists (user_id);

create trigger lists_set_updated_at
before update on public.lists
for each row execute function public.set_updated_at();

-- One content type per list: exactly one of the three FKs is set, and it
-- must match the parent list's list_type (enforced in the actions layer,
-- since a cross-table check constraint can't see the parent row).
create table public.list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists (id) on delete cascade,
  "position" int not null,
  event_series_id uuid references public.event_series (id) on delete cascade,
  performer_id uuid references public.performers (id) on delete cascade,
  venue_id uuid references public.venues (id) on delete cascade,
  optional_note text,
  created_at timestamptz not null default now(),
  constraint list_items_exactly_one_target check (
    (case when event_series_id is null then 0 else 1 end)
    + (case when performer_id is null then 0 else 1 end)
    + (case when venue_id is null then 0 else 1 end) = 1
  )
);

create index list_items_list_id_idx on public.list_items ("list_id");
create unique index list_items_list_series_uidx on public.list_items (list_id, event_series_id) where event_series_id is not null;
create unique index list_items_list_performer_uidx on public.list_items (list_id, performer_id) where performer_id is not null;
create unique index list_items_list_venue_uidx on public.list_items (list_id, venue_id) where venue_id is not null;

create table public.list_likes (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (list_id, user_id)
);

create table public.list_saves (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (list_id, user_id)
);

create table public.list_comments (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index list_likes_list_id_idx on public.list_likes (list_id);
create index list_saves_list_id_idx on public.list_saves (list_id);
create index list_comments_list_id_idx on public.list_comments (list_id);
