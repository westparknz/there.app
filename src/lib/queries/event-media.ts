import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { ContentRelationship, EventContentItem } from "@/types/domain";

type Author = { username: string; display_name: string; avatar_url: string | null };

type RawMediaRow = {
  id: string;
  user_id: string;
  media_type: "photo" | "video";
  storage_path: string;
  caption: string | null;
  created_at: string;
  profiles: Author;
};

type RawAttendanceRow = {
  id: string;
  user_id: string;
  review: string | null;
  favourite_memory: string | null;
  rating: number | null;
  created_at: string;
  profiles: Author;
};

const TIER: Record<Exclude<ContentRelationship, null>, number> = { friend: 1, following: 2, mutual: 3 };

/**
 * The core "relationship > popularity" rule: for a set of contributors,
 * work out who's a friend (mutual follow), who's followed one-way, and
 * who's a mutual connection (followed by people the viewer follows but not
 * directly connected) — one small batch of queries, not N+1 per tile.
 */
async function getRelationshipMap(
  supabase: SupabaseClient<Database>,
  viewerId: string | null,
  authorIds: string[],
): Promise<Map<string, ContentRelationship>> {
  const map = new Map<string, ContentRelationship>();
  if (!viewerId || authorIds.length === 0) return map;

  const [{ data: followingRows }, { data: followerRows }] = await Promise.all([
    supabase.from("follows").select("following_id").eq("follower_id", viewerId),
    supabase.from("follows").select("follower_id").eq("following_id", viewerId),
  ]);
  const following = new Set((followingRows ?? []).map((r) => r.following_id));
  const followers = new Set((followerRows ?? []).map((r) => r.follower_id));

  let mutualConnectionIds = new Set<string>();
  if (following.size > 0) {
    const { data: secondDegreeRows } = await supabase
      .from("follows")
      .select("following_id")
      .in("follower_id", [...following])
      .in("following_id", authorIds);
    mutualConnectionIds = new Set((secondDegreeRows ?? []).map((r) => r.following_id));
  }

  for (const authorId of authorIds) {
    if (authorId === viewerId) continue; // no label needed for the viewer's own content
    if (following.has(authorId) && followers.has(authorId)) map.set(authorId, "friend");
    else if (following.has(authorId)) map.set(authorId, "following");
    else if (mutualConnectionIds.has(authorId)) map.set(authorId, "mutual");
    else map.set(authorId, null);
  }
  return map;
}

function byRelationshipThenRecency(a: { relationship: ContentRelationship; created_at: string }, b: typeof a) {
  const ta = a.relationship ? TIER[a.relationship] : 4;
  const tb = b.relationship ? TIER[b.relationship] : 4;
  if (ta !== tb) return ta - tb;
  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
}

/**
 * The event's whole community record — photos, videos, reviews and
 * memories — merged into one feed and ranked relationship-first: a
 * friend's ordinary photo outranks a stranger's popular one. Reviews/
 * memories come from `attendance`, so they're always from a confirmed
 * attendee; photo/video uploads are gated at submission time (see
 * add-from-your-night.tsx) so `attended` should likewise always be true,
 * but it's still verified here rather than assumed.
 */
export async function getEventContent(
  eventOccurrenceId: string,
  viewerId: string | null = null,
): Promise<EventContentItem[]> {
  const supabase = await createClient();

  const [{ data: mediaRows }, { data: attendanceRows }, { data: attendedUserRows }] = await Promise.all([
    supabase
      .from("event_media")
      .select(
        "id, user_id, media_type, storage_path, caption, created_at, profiles ( username, display_name, avatar_url )",
      )
      .eq("event_occurrence_id", eventOccurrenceId)
      .eq("is_public", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("attendance")
      .select(
        "id, user_id, review, favourite_memory, rating, created_at, profiles ( username, display_name, avatar_url )",
      )
      .eq("event_occurrence_id", eventOccurrenceId)
      .eq("is_public", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("attendance")
      .select("user_id")
      .eq("event_occurrence_id", eventOccurrenceId)
      .eq("attended", true),
  ]);

  const attendedUserIds = new Set((attendedUserRows ?? []).map((r) => r.user_id));
  const authorIds = [
    ...new Set([
      ...((mediaRows ?? []) as unknown as RawMediaRow[]).map((r) => r.user_id),
      ...((attendanceRows ?? []) as unknown as RawAttendanceRow[]).map((r) => r.user_id),
    ]),
  ];
  const relationships = await getRelationshipMap(supabase, viewerId, authorIds);

  const media: EventContentItem[] = ((mediaRows ?? []) as unknown as RawMediaRow[]).map((row) => ({
    kind: row.media_type,
    id: `media-${row.id}`,
    url: supabase.storage.from("event-media").getPublicUrl(row.storage_path).data.publicUrl,
    caption: row.caption,
    created_at: row.created_at,
    profile: row.profiles,
    attended: attendedUserIds.has(row.user_id),
    relationship: relationships.get(row.user_id) ?? null,
  }));

  const reviews: EventContentItem[] = [];
  const memories: EventContentItem[] = [];
  for (const row of (attendanceRows ?? []) as unknown as RawAttendanceRow[]) {
    const relationship = relationships.get(row.user_id) ?? null;
    if (row.review) {
      reviews.push({
        kind: "review",
        id: `review-${row.id}`,
        text: row.review,
        rating: row.rating,
        created_at: row.created_at,
        profile: row.profiles,
        attended: true,
        relationship,
      });
    }
    if (row.favourite_memory) {
      memories.push({
        kind: "memory",
        id: `memory-${row.id}`,
        text: row.favourite_memory,
        created_at: row.created_at,
        profile: row.profiles,
        attended: true,
        relationship,
      });
    }
  }

  return [...media, ...reviews, ...memories].sort(byRelationshipThenRecency);
}

export interface MosaicItem {
  url: string;
  type: "photo" | "video";
  relationship: ContentRelationship;
}

export interface EventMosaic {
  items: MosaicItem[];
  attendedCount: number;
  contentCount: number;
  /** First name shown when the top-ranked contributor is someone the viewer knows, e.g. "Angel was THERE". */
  topContributorName: string | null;
}

/**
 * Batched (one query, not N+1) photo/video previews + attendance counts for
 * a set of events, ranked relationship-first — what a browse card needs to
 * preview the night rather than show a static poster, and to know whose
 * face to lead with.
 */
export async function getEventMediaThumbnails(
  eventOccurrenceIds: string[],
  viewerId: string | null = null,
  perEvent = 6,
): Promise<Map<string, EventMosaic>> {
  const map = new Map<string, EventMosaic>();
  if (eventOccurrenceIds.length === 0) return map;
  const supabase = await createClient();

  const [{ data: mediaRows }, { data: attendanceRows }] = await Promise.all([
    supabase
      .from("event_media")
      .select("event_occurrence_id, user_id, storage_path, media_type, created_at, profiles ( display_name )")
      .eq("is_public", true)
      .in("event_occurrence_id", eventOccurrenceIds)
      .order("created_at", { ascending: false }),
    supabase
      .from("attendance")
      .select("event_occurrence_id")
      .eq("attended", true)
      .in("event_occurrence_id", eventOccurrenceIds),
  ]);

  const attendedCounts = new Map<string, number>();
  for (const row of attendanceRows ?? []) {
    attendedCounts.set(row.event_occurrence_id, (attendedCounts.get(row.event_occurrence_id) ?? 0) + 1);
  }

  type RawThumbRow = {
    event_occurrence_id: string;
    user_id: string;
    storage_path: string;
    media_type: "photo" | "video";
    created_at: string;
    profiles: { display_name: string };
  };
  const rows = (mediaRows ?? []) as unknown as RawThumbRow[];
  const relationships = await getRelationshipMap(supabase, viewerId, [...new Set(rows.map((r) => r.user_id))]);

  const rowsByEvent = new Map<string, RawThumbRow[]>();
  for (const row of rows) {
    const list = rowsByEvent.get(row.event_occurrence_id) ?? [];
    list.push(row);
    rowsByEvent.set(row.event_occurrence_id, list);
  }

  for (const [eventId, eventRows] of rowsByEvent) {
    const ranked = eventRows
      .map((row) => ({ row, relationship: relationships.get(row.user_id) ?? null }))
      .sort((a, b) =>
        byRelationshipThenRecency(
          { relationship: a.relationship, created_at: a.row.created_at },
          { relationship: b.relationship, created_at: b.row.created_at },
        ),
      );
    const top = ranked[0];
    map.set(eventId, {
      items: ranked.slice(0, perEvent).map(({ row, relationship }) => ({
        url: supabase.storage.from("event-media").getPublicUrl(row.storage_path).data.publicUrl,
        type: row.media_type,
        relationship,
      })),
      attendedCount: attendedCounts.get(eventId) ?? 0,
      contentCount: eventRows.length,
      topContributorName: top?.relationship ? top.row.profiles.display_name : null,
    });
  }

  return map;
}
