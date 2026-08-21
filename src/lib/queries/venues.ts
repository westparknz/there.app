import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type { EventOccurrenceWithDetails } from "@/types/domain";

export type Venue = Database["public"]["Tables"]["venues"]["Row"];

const EVENT_OCCURRENCE_SELECT = `
  id, slug, start_datetime, end_datetime, city, ticket_url, status, source_type, verification_state, community_request_id,
  event_series ( id, title, slug, poster_url, category, description,
    performers ( id, name, slug, image_url, performer_type ) ),
  venues ( id, name, slug, city, image_url )
`;

export async function listVenues(): Promise<Venue[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("venues").select("*").order("name");
  return data ?? [];
}

export async function getVenueBySlug(slug: string): Promise<Venue | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("venues").select("*").eq("slug", slug).maybeSingle();
  return data;
}

export interface VenueStats {
  memberCount: number;
  upcomingEvents: EventOccurrenceWithDetails[];
  recentEvents: EventOccurrenceWithDetails[];
  mostAttended: { event: EventOccurrenceWithDetails; count: number }[];
  myVisitCount: number;
}

export async function getVenueStats(venueId: string): Promise<VenueStats> {
  const supabase = await createClient();

  const { data: occurrences } = await supabase
    .from("event_occurrences")
    .select(EVENT_OCCURRENCE_SELECT)
    .eq("venue_id", venueId)
    .order("start_datetime", { ascending: false });

  const allEvents = (occurrences ?? []) as unknown as EventOccurrenceWithDetails[];
  const now = new Date();
  const upcomingEvents = allEvents
    .filter((e) => new Date(e.start_datetime) >= now && e.status === "scheduled")
    .sort((a, b) => a.start_datetime.localeCompare(b.start_datetime));
  const recentEvents = allEvents.filter((e) => new Date(e.start_datetime) < now).slice(0, 6);

  const eventIds = allEvents.map((e) => e.id);
  let memberCount = 0;
  const mostAttended: { event: EventOccurrenceWithDetails; count: number }[] = [];

  if (eventIds.length > 0) {
    const { data: attendanceRows } = await supabase
      .from("attendance")
      .select("user_id, event_occurrence_id")
      .in("event_occurrence_id", eventIds)
      .eq("attended", true);

    const rows = attendanceRows ?? [];
    memberCount = new Set(rows.map((r) => r.user_id)).size;

    const countsByEvent = new Map<string, number>();
    for (const row of rows) {
      countsByEvent.set(row.event_occurrence_id, (countsByEvent.get(row.event_occurrence_id) ?? 0) + 1);
    }
    for (const event of allEvents) {
      const count = countsByEvent.get(event.id) ?? 0;
      if (count > 0) mostAttended.push({ event, count });
    }
    mostAttended.sort((a, b) => b.count - a.count);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  let myVisitCount = 0;
  if (user) {
    const { data: visit } = await supabase
      .from("user_venue_visits")
      .select("visit_count")
      .eq("user_id", user.id)
      .eq("venue_id", venueId)
      .maybeSingle();
    myVisitCount = visit?.visit_count ?? 0;
  }

  return {
    memberCount,
    upcomingEvents,
    recentEvents,
    mostAttended: mostAttended.slice(0, 5),
    myVisitCount,
  };
}
