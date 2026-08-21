import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { VenuePassportEntry } from "@/types/domain";

/**
 * Two queries, not one embedded select: `user_venue_visits` is a plain view
 * (no real FK constraint to `venues`), so PostgREST can't resolve a
 * `venues (...)` embed through it — that query silently returns no rows.
 */
export async function getUserVenuePassport(profileId: string): Promise<VenuePassportEntry[]> {
  const supabase = await createClient();
  const { data: visits } = await supabase
    .from("user_venue_visits")
    .select("venue_id, visit_count, first_visit, last_visit")
    .eq("user_id", profileId)
    .order("first_visit", { ascending: true });

  if (!visits || visits.length === 0) return [];

  const { data: venues } = await supabase
    .from("venues")
    .select("id, name, slug, city, image_url")
    .in(
      "id",
      visits.map((v) => v.venue_id),
    );

  const venueById = new Map((venues ?? []).map((v) => [v.id, v]));

  return visits.flatMap((visit) => {
    const venue = venueById.get(visit.venue_id);
    if (!venue) return [];
    return [
      {
        venue,
        visit_count: visit.visit_count,
        first_visit: visit.first_visit,
        last_visit: visit.last_visit,
      },
    ];
  });
}
