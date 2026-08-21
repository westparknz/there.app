import "server-only";
import { createClient } from "@/lib/supabase/server";

export interface FeedUser {
  username: string;
  display_name: string;
  avatar_url: string | null;
}

export interface FeedEvent {
  slug: string;
  title: string;
  performerName: string | null;
  venueName: string;
}

export type ActivityItem =
  | {
      type: "attendance";
      id: string;
      created_at: string;
      user: FeedUser;
      event: FeedEvent;
      rating: number | null;
      review: string | null;
    }
  | {
      type: "saved";
      id: string;
      created_at: string;
      user: FeedUser;
      event: FeedEvent;
      status: "saved" | "going";
    };

const OCCURRENCE_FIELDS = `
  event_series ( title, performers ( name ) ),
  venues ( name )
`;

/** Chronological activity from `userIds` (self + who they follow), newest first. */
export async function getActivityForUsers(userIds: string[], limit = 30): Promise<ActivityItem[]> {
  if (userIds.length === 0) return [];
  const supabase = await createClient();

  const [{ data: attendanceRows }, { data: savedRows }] = await Promise.all([
    supabase
      .from("attendance")
      .select(
        `id, rating, review, created_at, is_public,
         profiles ( username, display_name, avatar_url ),
         event_occurrences ( slug, ${OCCURRENCE_FIELDS} )`,
      )
      .in("user_id", userIds)
      .eq("attended", true)
      .eq("is_public", true)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("saved_events")
      .select(
        `id, status, created_at,
         profiles ( username, display_name, avatar_url ),
         event_occurrences ( slug, ${OCCURRENCE_FIELDS} )`,
      )
      .in("user_id", userIds)
      .order("created_at", { ascending: false })
      .limit(limit),
  ]);

  type RawRow = {
    id: string;
    created_at: string;
    profiles: FeedUser;
    event_occurrences: {
      slug: string;
      event_series: { title: string; performers: { name: string } | null };
      venues: { name: string };
    };
  };

  const toEvent = (row: RawRow): FeedEvent => ({
    slug: row.event_occurrences.slug,
    title: row.event_occurrences.event_series.title,
    performerName: row.event_occurrences.event_series.performers?.name ?? null,
    venueName: row.event_occurrences.venues.name,
  });

  const attendanceItems: ActivityItem[] = ((attendanceRows ?? []) as unknown as (RawRow & {
    rating: number | null;
    review: string | null;
  })[]).map((row) => ({
    type: "attendance",
    id: row.id,
    created_at: row.created_at,
    user: row.profiles,
    event: toEvent(row),
    rating: row.rating,
    review: row.review,
  }));

  const savedItems: ActivityItem[] = ((savedRows ?? []) as unknown as (RawRow & {
    status: "saved" | "going";
  })[]).map((row) => ({
    type: "saved",
    id: row.id,
    created_at: row.created_at,
    user: row.profiles,
    event: toEvent(row),
    status: row.status,
  }));

  return [...attendanceItems, ...savedItems]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, limit);
}

export async function getFollowingIds(userId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("follows").select("following_id").eq("follower_id", userId);
  return (data ?? []).map((f) => f.following_id);
}

export interface EventFriends {
  attended: FeedUser[];
  saved: FeedUser[];
}

/** Followed users who attended (publicly) or saved a given event occurrence. */
export async function getFriendsForEvent(
  eventOccurrenceId: string,
  followingIds: string[],
): Promise<EventFriends> {
  if (followingIds.length === 0) return { attended: [], saved: [] };
  const supabase = await createClient();

  const [{ data: attendedRows }, { data: savedRows }] = await Promise.all([
    supabase
      .from("attendance")
      .select("profiles ( username, display_name, avatar_url )")
      .eq("event_occurrence_id", eventOccurrenceId)
      .eq("attended", true)
      .eq("is_public", true)
      .in("user_id", followingIds),
    supabase
      .from("saved_events")
      .select("profiles ( username, display_name, avatar_url )")
      .eq("event_occurrence_id", eventOccurrenceId)
      .in("user_id", followingIds),
  ]);

  return {
    attended: ((attendedRows ?? []) as unknown as { profiles: FeedUser }[]).map((r) => r.profiles),
    saved: ((savedRows ?? []) as unknown as { profiles: FeedUser }[]).map((r) => r.profiles),
  };
}
