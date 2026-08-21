import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { EventCategory } from "@/types/database";
import type { EventOccurrenceWithDetails, EventStats, ReviewWithAuthor } from "@/types/domain";
import type { FeedUser } from "@/lib/queries/feed";

const EVENT_OCCURRENCE_SELECT = `
  id, slug, start_datetime, end_datetime, city, ticket_url, status, source_type, verification_state, community_request_id,
  event_series ( id, title, slug, poster_url, category, description,
    performers ( id, name, slug, image_url, performer_type ) ),
  venues ( id, name, slug, city, image_url )
`;

export async function getEventBySlug(slug: string): Promise<EventOccurrenceWithDetails | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("event_occurrences")
    .select(EVENT_OCCURRENCE_SELECT)
    .eq("slug", slug)
    .maybeSingle();
  return data as unknown as EventOccurrenceWithDetails | null;
}

export async function getUpcomingEvents(opts: {
  category?: EventCategory;
  limit?: number;
} = {}): Promise<EventOccurrenceWithDetails[]> {
  const supabase = await createClient();
  const query = supabase
    .from("event_occurrences")
    .select(EVENT_OCCURRENCE_SELECT)
    .eq("status", "scheduled")
    .gte("start_datetime", new Date().toISOString())
    .order("start_datetime", { ascending: true });

  const { data } = await query;
  let results = (data ?? []) as unknown as EventOccurrenceWithDetails[];

  if (opts.category) results = results.filter((e) => e.event_series.category === opts.category);
  if (opts.limit) results = results.slice(0, opts.limit);

  return results;
}

/** Scheduled events within the next 7 days, for Discover's "Happening this week". */
export async function getEventsThisWeek(limit = 8): Promise<EventOccurrenceWithDetails[]> {
  const supabase = await createClient();
  const weekFromNow = new Date();
  weekFromNow.setDate(weekFromNow.getDate() + 7);

  const { data } = await supabase
    .from("event_occurrences")
    .select(EVENT_OCCURRENCE_SELECT)
    .eq("status", "scheduled")
    .gte("start_datetime", new Date().toISOString())
    .lte("start_datetime", weekFromNow.toISOString())
    .order("start_datetime", { ascending: true })
    .limit(limit);

  return (data ?? []) as unknown as EventOccurrenceWithDetails[];
}

/** Scheduled events starting later today, for Discover's "Tonight in Auckland". */
export async function getEventsToday(limit = 6): Promise<EventOccurrenceWithDetails[]> {
  const supabase = await createClient();
  const now = new Date();
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  const { data } = await supabase
    .from("event_occurrences")
    .select(EVENT_OCCURRENCE_SELECT)
    .eq("status", "scheduled")
    .gte("start_datetime", now.toISOString())
    .lte("start_datetime", endOfDay.toISOString())
    .order("start_datetime", { ascending: true })
    .limit(limit);

  return (data ?? []) as unknown as EventOccurrenceWithDetails[];
}

export interface PopularEvent {
  event: EventOccurrenceWithDetails;
  interestedCount: number;
  goingCount: number;
  attendedCount: number;
}

/**
 * Ranked by real engagement (interested + going + attended), not just
 * chronology — Discover's "Popular this week". Events with zero signal are
 * dropped rather than padded in, so the section can be hidden when there's
 * genuinely nothing popular yet instead of showing quiet events as if they
 * were trending.
 */
export async function getPopularEventsThisWeek(limit = 6): Promise<PopularEvent[]> {
  const candidates = await getEventsThisWeek(40);
  if (candidates.length === 0) return [];
  const supabase = await createClient();
  const ids = candidates.map((e) => e.id);

  const [{ data: savedRows }, { data: attendanceRows }] = await Promise.all([
    supabase.from("saved_events").select("event_occurrence_id, status").in("event_occurrence_id", ids),
    supabase
      .from("attendance")
      .select("event_occurrence_id")
      .eq("attended", true)
      .in("event_occurrence_id", ids),
  ]);

  const interested = new Map<string, number>();
  const going = new Map<string, number>();
  for (const row of savedRows ?? []) {
    const map = row.status === "going" ? going : interested;
    map.set(row.event_occurrence_id, (map.get(row.event_occurrence_id) ?? 0) + 1);
  }
  const attended = new Map<string, number>();
  for (const row of attendanceRows ?? []) {
    attended.set(row.event_occurrence_id, (attended.get(row.event_occurrence_id) ?? 0) + 1);
  }

  return candidates
    .map((event) => ({
      event,
      interestedCount: interested.get(event.id) ?? 0,
      goingCount: going.get(event.id) ?? 0,
      attendedCount: attended.get(event.id) ?? 0,
    }))
    .filter((e) => e.interestedCount + e.goingCount + e.attendedCount > 0)
    .sort(
      (a, b) =>
        b.interestedCount + b.goingCount * 2 + b.attendedCount * 2 -
        (a.interestedCount + a.goingCount * 2 + a.attendedCount * 2),
    )
    .slice(0, limit);
}

export interface FriendsGoingEvent {
  event: EventOccurrenceWithDetails;
  friends: FeedUser[];
}

/** Upcoming events with which specific followed friends are Interested/Going — for avatar stacks on the card. */
export async function getFriendsGoingEvents(
  followingIds: string[],
  limit = 6,
): Promise<FriendsGoingEvent[]> {
  if (followingIds.length === 0) return [];
  const supabase = await createClient();

  const { data: savedRows } = await supabase
    .from("saved_events")
    .select("event_occurrence_id, profiles ( username, display_name, avatar_url )")
    .in("user_id", followingIds);

  const friendsByEvent = new Map<string, FeedUser[]>();
  for (const row of (savedRows ?? []) as unknown as { event_occurrence_id: string; profiles: FeedUser }[]) {
    const list = friendsByEvent.get(row.event_occurrence_id) ?? [];
    list.push(row.profiles);
    friendsByEvent.set(row.event_occurrence_id, list);
  }

  const occurrenceIds = [...friendsByEvent.keys()];
  if (occurrenceIds.length === 0) return [];

  const { data } = await supabase
    .from("event_occurrences")
    .select(EVENT_OCCURRENCE_SELECT)
    .in("id", occurrenceIds)
    .eq("status", "scheduled")
    .gte("start_datetime", new Date().toISOString())
    .order("start_datetime", { ascending: true })
    .limit(limit);

  return ((data ?? []) as unknown as EventOccurrenceWithDetails[]).map((event) => ({
    event,
    friends: friendsByEvent.get(event.id) ?? [],
  }));
}

/** Events that entered the database through the community request pipeline specifically. */
export async function getCommunitySubmittedEvents(limit = 8): Promise<EventOccurrenceWithDetails[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("event_occurrences")
    .select(EVENT_OCCURRENCE_SELECT)
    .eq("source_type", "community_submitted")
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []) as unknown as EventOccurrenceWithDetails[];
}

export async function getRecentlyCompletedEvents(limit = 8): Promise<EventOccurrenceWithDetails[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("event_occurrences")
    .select(EVENT_OCCURRENCE_SELECT)
    .eq("status", "completed")
    .order("start_datetime", { ascending: false })
    .limit(limit);

  return (data ?? []) as unknown as EventOccurrenceWithDetails[];
}

/** Upcoming events that people the viewer follows have saved or are going to. */
export async function getFriendsInterestedEvents(
  followingIds: string[],
  limit = 8,
): Promise<EventOccurrenceWithDetails[]> {
  if (followingIds.length === 0) return [];
  const supabase = await createClient();

  const { data: savedRows } = await supabase
    .from("saved_events")
    .select("event_occurrence_id")
    .in("user_id", followingIds);

  const occurrenceIds = [...new Set((savedRows ?? []).map((r) => r.event_occurrence_id))];
  if (occurrenceIds.length === 0) return [];

  const { data } = await supabase
    .from("event_occurrences")
    .select(EVENT_OCCURRENCE_SELECT)
    .in("id", occurrenceIds)
    .eq("status", "scheduled")
    .order("start_datetime", { ascending: true })
    .limit(limit);

  return (data ?? []) as unknown as EventOccurrenceWithDetails[];
}

export async function getNewestEvents(limit = 8): Promise<EventOccurrenceWithDetails[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("event_occurrences")
    .select(EVENT_OCCURRENCE_SELECT)
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []) as unknown as EventOccurrenceWithDetails[];
}

export type EventWhen = "upcoming" | "past" | "all";

/**
 * MVP-scale search: the whole catalog is small (dozens of rows), so it's
 * simplest and most reliable to fetch a bounded set with details embedded
 * and filter in this function, rather than fight PostgREST's cross-table
 * OR-filter syntax for matching a search term against joined tables.
 */
export async function searchEvents(opts: {
  q?: string;
  category?: EventCategory | "all";
  venueSlug?: string;
  when?: EventWhen;
}): Promise<EventOccurrenceWithDetails[]> {
  const supabase = await createClient();
  let query = supabase
    .from("event_occurrences")
    .select(EVENT_OCCURRENCE_SELECT)
    .order("start_datetime", { ascending: opts.when !== "past" });

  const now = new Date().toISOString();
  if (opts.when === "upcoming") query = query.gte("start_datetime", now);
  if (opts.when === "past") query = query.lt("start_datetime", now);

  const { data } = await query;
  let results = (data ?? []) as unknown as EventOccurrenceWithDetails[];

  if (opts.category && opts.category !== "all") {
    results = results.filter((e) => e.event_series.category === opts.category);
  }
  if (opts.venueSlug) {
    results = results.filter((e) => e.venues.slug === opts.venueSlug);
  }
  if (opts.q?.trim()) {
    const q = opts.q.trim().toLowerCase();
    results = results.filter(
      (e) =>
        e.event_series.title.toLowerCase().includes(q) ||
        e.event_series.performers?.name.toLowerCase().includes(q) ||
        e.venues.name.toLowerCase().includes(q),
    );
  }

  return results;
}

export async function getEventStats(eventOccurrenceId: string): Promise<EventStats> {
  const supabase = await createClient();
  const { count: attendedCount } = await supabase
    .from("attendance")
    .select("id", { count: "exact", head: true })
    .eq("event_occurrence_id", eventOccurrenceId)
    .eq("attended", true);

  const { count: memoryCount } = await supabase
    .from("attendance")
    .select("id", { count: "exact", head: true })
    .eq("event_occurrence_id", eventOccurrenceId)
    .eq("is_public", true)
    .not("favourite_memory", "is", null);

  const { data: ratingRows } = await supabase
    .from("attendance")
    .select("rating")
    .eq("event_occurrence_id", eventOccurrenceId)
    .not("rating", "is", null);

  const ratings = (ratingRows ?? []).map((r) => r.rating as number);
  const averageRating = ratings.length
    ? ratings.reduce((sum, r) => sum + r, 0) / ratings.length
    : null;

  const bucketCounts = new Map<number, number>();
  for (const r of ratings) bucketCounts.set(r, (bucketCounts.get(r) ?? 0) + 1);
  const distribution = Array.from({ length: 10 }, (_, i) => (i + 1) * 0.5)
    .map((rating) => ({ rating, count: bucketCounts.get(rating) ?? 0 }))
    .reverse();

  return {
    attendedCount: attendedCount ?? 0,
    memoryCount: memoryCount ?? 0,
    averageRating,
    ratingCount: ratings.length,
    distribution,
  };
}

export async function getEventReviews(eventOccurrenceId: string): Promise<ReviewWithAuthor[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("attendance")
    .select(
      "id, rating, review, created_at, updated_at, profiles ( username, display_name, avatar_url )",
    )
    .eq("event_occurrence_id", eventOccurrenceId)
    .eq("is_public", true)
    .not("review", "is", null)
    .order("created_at", { ascending: false });

  return (data ?? []) as unknown as ReviewWithAuthor[];
}
