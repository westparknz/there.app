-- THERE — RLS for the social/lists expansion (0003_social_schema.sql)

-- request_supporters -------------------------------------------------------
alter table public.request_supporters enable row level security;

create policy "Request support counts are publicly readable"
on public.request_supporters for select
using (true);

create policy "Users can support a request as themselves"
on public.request_supporters for insert
with check (auth.uid() = user_id);

create policy "Users can withdraw their own support"
on public.request_supporters for delete
using (auth.uid() = user_id);

-- review_likes / review_comments ------------------------------------------
-- Only attaches to public reviews — a private attendance entry can't be
-- liked/commented on by anyone, including via a stale client reference.
alter table public.review_likes enable row level security;

create policy "Review likes are publicly readable"
on public.review_likes for select
using (true);

create policy "Users can like a public review as themselves"
on public.review_likes for insert
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.attendance a
    where a.id = attendance_id and a.is_public = true
  )
);

create policy "Users can remove their own like"
on public.review_likes for delete
using (auth.uid() = user_id);

alter table public.review_comments enable row level security;

create policy "Review comments are publicly readable"
on public.review_comments for select
using (true);

create policy "Users can comment on a public review as themselves"
on public.review_comments for insert
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.attendance a
    where a.id = attendance_id and a.is_public = true
  )
);

create policy "Users can delete their own comment"
on public.review_comments for delete
using (auth.uid() = user_id);

-- lists ----------------------------------------------------------------
alter table public.lists enable row level security;

create policy "Public lists are readable by anyone, private by owner"
on public.lists for select
using (visibility = 'public' or auth.uid() = user_id);

create policy "Users can create their own lists"
on public.lists for insert
with check (auth.uid() = user_id);

create policy "Users can update their own lists"
on public.lists for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete their own lists"
on public.lists for delete
using (auth.uid() = user_id);

-- list_items: visibility/ownership always deferred to the parent list.
alter table public.list_items enable row level security;

create policy "List items follow their list's visibility"
on public.list_items for select
using (
  exists (
    select 1 from public.lists l
    where l.id = list_id and (l.visibility = 'public' or l.user_id = auth.uid())
  )
);

create policy "Only the list owner can manage its items"
on public.list_items for all
using (exists (select 1 from public.lists l where l.id = list_id and l.user_id = auth.uid()))
with check (exists (select 1 from public.lists l where l.id = list_id and l.user_id = auth.uid()));

-- list_likes / list_saves / list_comments ---------------------------------
alter table public.list_likes enable row level security;

create policy "List likes are publicly readable"
on public.list_likes for select
using (true);

create policy "Users can like a list as themselves"
on public.list_likes for insert
with check (auth.uid() = user_id);

create policy "Users can remove their own list like"
on public.list_likes for delete
using (auth.uid() = user_id);

alter table public.list_saves enable row level security;

create policy "List saves are publicly readable"
on public.list_saves for select
using (true);

create policy "Users can save a list as themselves"
on public.list_saves for insert
with check (auth.uid() = user_id);

create policy "Users can remove their own list save"
on public.list_saves for delete
using (auth.uid() = user_id);

alter table public.list_comments enable row level security;

create policy "List comments are publicly readable"
on public.list_comments for select
using (true);

create policy "Users can comment on a list as themselves"
on public.list_comments for insert
with check (auth.uid() = user_id);

create policy "Users can delete their own list comment"
on public.list_comments for delete
using (auth.uid() = user_id);
