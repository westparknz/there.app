import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { DiaryEntry, SavedEventEntry } from "@/types/domain";

const OCCURRENCE_FIELDS = `
  id, slug, start_datetime,
  event_series ( id, title, slug, poster_url, category, description,
    performers ( id, name, slug, image_url, performer_type ) ),
  venues ( id, name, slug, city, image_url )
`;

/** Chronological (most recent first), RLS already limits private rows to their owner. */
export async function getUserDiary(profileId: string): Promise<DiaryEntry[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("attendance")
    .select(`id, rating, review, is_public, created_at, event_occurrences ( ${OCCURRENCE_FIELDS} )`)
    .eq("user_id", profileId)
    .eq("attended", true)
    .order("created_at", { ascending: false });

  const rows = (data ?? []) as unknown as DiaryEntry[];
  return rows.sort(
    (a, b) =>
      new Date(b.event_occurrences.start_datetime).getTime() -
      new Date(a.event_occurrences.start_datetime).getTime(),
  );
}

export async function getUserReviews(profileId: string): Promise<DiaryEntry[]> {
  const entries = await getUserDiary(profileId);
  return entries.filter((e) => e.review);
}

export async function getUserSavedEvents(profileId: string): Promise<SavedEventEntry[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("saved_events")
    .select(`id, status, created_at, event_occurrences ( ${OCCURRENCE_FIELDS} )`)
    .eq("user_id", profileId)
    .order("created_at", { ascending: false });

  return (data ?? []) as unknown as SavedEventEntry[];
}
