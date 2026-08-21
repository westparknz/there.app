import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type { EventOccurrenceWithDetails, ReviewWithAuthor } from "@/types/domain";

export type Performer = Database["public"]["Tables"]["performers"]["Row"];

const EVENT_OCCURRENCE_SELECT = `
  id, slug, start_datetime, end_datetime, city, ticket_url, status, source_type, verification_state, community_request_id,
  event_series ( id, title, slug, poster_url, category, description, performer_id,
    performers ( id, name, slug, image_url, performer_type ) ),
  venues ( id, name, slug, city, image_url )
`;

export async function listPerformers(): Promise<Performer[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("performers").select("*").order("name");
  return data ?? [];
}

export async function getPerformerBySlug(slug: string): Promise<Performer | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("performers").select("*").eq("slug", slug).maybeSingle();
  return data;
}

export interface PerformerStats {
  upcomingEvents: EventOccurrenceWithDetails[];
  pastEvents: EventOccurrenceWithDetails[];
  averageRating: number | null;
  viewerCount: number;
  reviews: ReviewWithAuthor[];
}

export async function getPerformerStats(performerId: string): Promise<PerformerStats> {
  const supabase = await createClient();

  const { data: seriesRows } = await supabase
    .from("event_series")
    .select("id")
    .eq("performer_id", performerId);
  const seriesIds = (seriesRows ?? []).map((s) => s.id);

  if (seriesIds.length === 0) {
    return { upcomingEvents: [], pastEvents: [], averageRating: null, viewerCount: 0, reviews: [] };
  }

  const { data: occurrences } = await supabase
    .from("event_occurrences")
    .select(EVENT_OCCURRENCE_SELECT)
    .in("event_series_id", seriesIds)
    .order("start_datetime", { ascending: false });

  const allEvents = (occurrences ?? []) as unknown as EventOccurrenceWithDetails[];
  const now = new Date();
  const upcomingEvents = allEvents
    .filter((e) => new Date(e.start_datetime) >= now && e.status === "scheduled")
    .sort((a, b) => a.start_datetime.localeCompare(b.start_datetime));
  const pastEvents = allEvents.filter((e) => new Date(e.start_datetime) < now);

  const eventIds = allEvents.map((e) => e.id);
  let averageRating: number | null = null;
  let viewerCount = 0;
  let reviews: ReviewWithAuthor[] = [];

  if (eventIds.length > 0) {
    const { data: attendanceRows } = await supabase
      .from("attendance")
      .select("user_id, rating")
      .in("event_occurrence_id", eventIds)
      .eq("attended", true);

    const rows = attendanceRows ?? [];
    viewerCount = new Set(rows.map((r) => r.user_id)).size;
    const ratings = rows.map((r) => r.rating).filter((r): r is number => r != null);
    averageRating = ratings.length ? ratings.reduce((s, r) => s + r, 0) / ratings.length : null;

    const { data: reviewRows } = await supabase
      .from("attendance")
      .select(
        "id, rating, review, created_at, updated_at, profiles ( username, display_name, avatar_url )",
      )
      .in("event_occurrence_id", eventIds)
      .eq("is_public", true)
      .not("review", "is", null)
      .order("created_at", { ascending: false });
    reviews = (reviewRows ?? []) as unknown as ReviewWithAuthor[];
  }

  return { upcomingEvents, pastEvents, averageRating, viewerCount, reviews };
}
