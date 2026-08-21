-- THERE — homepage hero carousel
--
-- Curated, not purely attendance-ranked: a pure "most were-THERE" ranking
-- would never surface an upcoming Community Submitted event (zero
-- attendance by definition), which is exactly the case the hero carousel
-- needs to demonstrate provenance/verification tags for.
alter table public.event_occurrences
  add column is_featured boolean not null default false;

create index event_occurrences_is_featured_idx on public.event_occurrences (is_featured) where is_featured;
