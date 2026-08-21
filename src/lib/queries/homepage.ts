import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { JustLoggedItem } from "@/types/domain";
import type { EventSourceType, VerificationState } from "@/types/database";

const OCCURRENCE_FIELDS = `
  event_series ( title, poster_url, performers ( name ) ),
  venues ( name )
`;

type RawRow = {
  id: string;
  rating: number | null;
  review: string | null;
  favourite_memory: string | null;
  created_at: string;
  profiles: { username: string; display_name: string; avatar_url: string | null };
  event_occurrences: {
    slug: string;
    event_series: { title: string; poster_url: string | null; performers: { name: string } | null };
    venues: { name: string };
  };
};

function toItem(row: RawRow): JustLoggedItem {
  return {
    id: row.id,
    kind: row.favourite_memory && !row.review ? "memory" : "attendance",
    rating: row.rating,
    review: row.review,
    favourite_memory: row.favourite_memory,
    created_at: row.created_at,
    profile: row.profiles,
    event: {
      slug: row.event_occurrences.slug,
      title: row.event_occurrences.event_series.title,
      poster_url: row.event_occurrences.event_series.poster_url,
      performerName: row.event_occurrences.event_series.performers?.name ?? null,
      venueName: row.event_occurrences.venues.name,
    },
  };
}

/**
 * The public "Just Logged" rail — most recent public attendance across
 * every member, readable while logged out. This is what proves THERE is an
 * active social record, not a static catalog.
 */
export async function getJustLoggedActivity(limit = 12): Promise<JustLoggedItem[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("attendance")
    .select(
      `id, rating, review, favourite_memory, created_at,
       profiles ( username, display_name, avatar_url ),
       event_occurrences ( slug, ${OCCURRENCE_FIELDS} )`,
    )
    .eq("attended", true)
    .eq("is_public", true)
    .order("created_at", { ascending: false })
    .limit(limit);

  return ((data ?? []) as unknown as RawRow[]).map(toItem);
}

export interface HeroEvent {
  attendedCount: number;
  eventId: string;
  eventSlug: string;
  eventTitle: string;
  performerName: string | null;
  posterUrl: string | null;
  venueName: string;
  city: string;
  startDatetime: string;
  sourceType: EventSourceType;
  verificationState: VerificationState;
  interestedCount: number;
  goingCount: number;
  friendAttendedCount: number;
  memory: { text: string; authorName: string } | null;
}

type FeaturedRow = {
  id: string;
  slug: string;
  start_datetime: string;
  city: string;
  source_type: EventSourceType;
  verification_state: VerificationState;
  event_series: { title: string; poster_url: string | null; performers: { name: string } | null };
  venues: { name: string };
};

/**
 * The homepage hero is a carousel of curated events, not a brand statement
 * — per design_guidelines.homepage.hero, one real event per slide with its
 * attendance count and provenance. Curated via `is_featured` rather than
 * ranked purely by attendance, since an upcoming Community Submitted event
 * (zero attendance by definition) still needs to appear to demonstrate
 * provenance/verification tags.
 */
export async function getHeroEvents(followingIds: string[] = []): Promise<HeroEvent[]> {
  const supabase = await createClient();

  const { data: rawEvents } = await supabase
    .from("event_occurrences")
    .select(`id, slug, start_datetime, city, source_type, verification_state, ${OCCURRENCE_FIELDS}`)
    .eq("is_featured", true)
    .order("start_datetime", { ascending: true });

  const events = (rawEvents ?? []) as unknown as FeaturedRow[];
  if (events.length === 0) return [];

  const eventIds = events.map((e) => e.id);

  const [{ data: attendanceRows }, { data: savedRows }, { data: memoryRows }] = await Promise.all([
    supabase.from("attendance").select("event_occurrence_id, user_id").eq("attended", true).in("event_occurrence_id", eventIds),
    supabase.from("saved_events").select("event_occurrence_id, status").in("event_occurrence_id", eventIds),
    supabase
      .from("attendance")
      .select("event_occurrence_id, review, favourite_memory, profiles ( display_name )")
      .eq("is_public", true)
      .in("event_occurrence_id", eventIds)
      .order("created_at", { ascending: false }),
  ]);

  const attendedCounts = new Map<string, number>();
  const friendAttendedCounts = new Map<string, number>();
  for (const row of attendanceRows ?? []) {
    attendedCounts.set(row.event_occurrence_id, (attendedCounts.get(row.event_occurrence_id) ?? 0) + 1);
    if (followingIds.includes(row.user_id)) {
      friendAttendedCounts.set(row.event_occurrence_id, (friendAttendedCounts.get(row.event_occurrence_id) ?? 0) + 1);
    }
  }
  const interestedCounts = new Map<string, number>();
  const goingCounts = new Map<string, number>();
  for (const row of savedRows ?? []) {
    const map = row.status === "going" ? goingCounts : interestedCounts;
    map.set(row.event_occurrence_id, (map.get(row.event_occurrence_id) ?? 0) + 1);
  }
  const memoryByEvent = new Map<string, { text: string; authorName: string }>();
  for (const row of (memoryRows ?? []) as unknown as {
    event_occurrence_id: string;
    review: string | null;
    favourite_memory: string | null;
    profiles: { display_name: string };
  }[]) {
    if (memoryByEvent.has(row.event_occurrence_id)) continue;
    const text = row.favourite_memory || row.review;
    if (text) memoryByEvent.set(row.event_occurrence_id, { text, authorName: row.profiles.display_name });
  }

  return events.map((event) => ({
    attendedCount: attendedCounts.get(event.id) ?? 0,
    eventId: event.id,
    eventSlug: event.slug,
    eventTitle: event.event_series.title,
    performerName: event.event_series.performers?.name ?? null,
    posterUrl: event.event_series.poster_url,
    venueName: event.venues.name,
    city: event.city,
    startDatetime: event.start_datetime,
    sourceType: event.source_type,
    verificationState: event.verification_state,
    interestedCount: interestedCounts.get(event.id) ?? 0,
    goingCount: goingCounts.get(event.id) ?? 0,
    friendAttendedCount: friendAttendedCounts.get(event.id) ?? 0,
    memory: memoryByEvent.get(event.id) ?? null,
  }));
}
