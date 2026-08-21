-- THERE — Row Level Security policies
--
-- Model: catalog tables (profiles, performers, venues, event_series,
-- event_occurrences) are readable by anyone and writable only by admins.
-- User-generated rows (attendance, saved_events, follows, event_requests)
-- are writable only by their owner, readable per the rules noted per table.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and is_admin = true
  );
$$;

-- profiles -------------------------------------------------------------
alter table public.profiles enable row level security;

create policy "Profiles are publicly readable"
on public.profiles for select
using (true);

create policy "Users can create their own profile"
on public.profiles for insert
with check (auth.uid() = id);

create policy "Users can update their own profile"
on public.profiles for update
using (auth.uid() = id)
with check (auth.uid() = id);

-- follows ----------------------------------------------------------------
alter table public.follows enable row level security;

create policy "Follows are publicly readable"
on public.follows for select
using (true);

create policy "Users can follow as themselves"
on public.follows for insert
with check (auth.uid() = follower_id);

create policy "Users can unfollow as themselves"
on public.follows for delete
using (auth.uid() = follower_id);

-- performers / venues / event_series / event_occurrences -----------------
-- Public read, admin-only write.
alter table public.performers enable row level security;
alter table public.venues enable row level security;
alter table public.event_series enable row level security;
alter table public.event_occurrences enable row level security;

create policy "Performers are publicly readable"
on public.performers for select using (true);
create policy "Admins can write performers"
on public.performers for all using (public.is_admin()) with check (public.is_admin());

create policy "Venues are publicly readable"
on public.venues for select using (true);
create policy "Admins can write venues"
on public.venues for all using (public.is_admin()) with check (public.is_admin());

create policy "Event series are publicly readable"
on public.event_series for select using (true);
create policy "Admins can write event series"
on public.event_series for all using (public.is_admin()) with check (public.is_admin());

create policy "Event occurrences are publicly readable"
on public.event_occurrences for select using (true);
create policy "Admins can write event occurrences"
on public.event_occurrences for all using (public.is_admin()) with check (public.is_admin());

-- attendance -------------------------------------------------------------
-- A private ("is_public = false") entry is only visible to its owner —
-- it still counts toward aggregate "X people were THERE" totals, which are
-- computed server-side with a count query rather than exposed via a row.
alter table public.attendance enable row level security;

create policy "Public attendance is readable by anyone, private by owner"
on public.attendance for select
using (is_public = true or auth.uid() = user_id);

create policy "Users can log their own attendance"
on public.attendance for insert
with check (auth.uid() = user_id);

create policy "Users can edit their own attendance"
on public.attendance for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete their own attendance"
on public.attendance for delete
using (auth.uid() = user_id);

-- saved_events -------------------------------------------------------------
-- No privacy flag in the brief's schema — saves are public like profiles,
-- so they can surface in friend activity.
alter table public.saved_events enable row level security;

create policy "Saved events are publicly readable"
on public.saved_events for select
using (true);

create policy "Users can save events as themselves"
on public.saved_events for insert
with check (auth.uid() = user_id);

create policy "Users can update their own saved events"
on public.saved_events for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can remove their own saved events"
on public.saved_events for delete
using (auth.uid() = user_id);

-- event_requests -----------------------------------------------------------
alter table public.event_requests enable row level security;

create policy "Users can view their own requests, admins view all"
on public.event_requests for select
using (auth.uid() = submitted_by or public.is_admin());

create policy "Users can submit requests as themselves"
on public.event_requests for insert
with check (auth.uid() = submitted_by);

create policy "Admins can update requests"
on public.event_requests for update
using (public.is_admin())
with check (public.is_admin());

-- analytics_events -----------------------------------------------------
alter table public.analytics_events enable row level security;

create policy "Anyone can record analytics events"
on public.analytics_events for insert
with check (user_id is null or user_id = auth.uid());

create policy "Only admins can read analytics"
on public.analytics_events for select
using (public.is_admin());
