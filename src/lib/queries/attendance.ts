import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database, SavedEventStatus } from "@/types/database";

export type AttendanceRow = Database["public"]["Tables"]["attendance"]["Row"];
export type SavedEventRow = Database["public"]["Tables"]["saved_events"]["Row"];

export interface MyEventStatus {
  attendance: AttendanceRow | null;
  saved: SavedEventRow | null;
}

/** The signed-in user's attendance + saved state for one event occurrence. */
export async function getMyEventStatus(eventOccurrenceId: string): Promise<MyEventStatus> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { attendance: null, saved: null };

  const [{ data: attendance }, { data: saved }] = await Promise.all([
    supabase
      .from("attendance")
      .select("*")
      .eq("user_id", user.id)
      .eq("event_occurrence_id", eventOccurrenceId)
      .maybeSingle(),
    supabase
      .from("saved_events")
      .select("*")
      .eq("user_id", user.id)
      .eq("event_occurrence_id", eventOccurrenceId)
      .maybeSingle(),
  ]);

  return { attendance, saved };
}

export interface InterestCounts {
  interested: number;
  going: number;
}

export async function getInterestCounts(eventOccurrenceId: string): Promise<InterestCounts> {
  const supabase = await createClient();
  const [{ count: interested }, { count: going }] = await Promise.all([
    supabase
      .from("saved_events")
      .select("id", { count: "exact", head: true })
      .eq("event_occurrence_id", eventOccurrenceId)
      .eq("status", "interested"),
    supabase
      .from("saved_events")
      .select("id", { count: "exact", head: true })
      .eq("event_occurrence_id", eventOccurrenceId)
      .eq("status", "going"),
  ]);
  return { interested: interested ?? 0, going: going ?? 0 };
}

export interface BatchEventStatus {
  interestedCount: number;
  goingCount: number;
  attendedCount: number;
  myInterestStatus: SavedEventStatus | null;
  myAttendance: AttendanceRow | null;
}

/**
 * Batched (one round of queries, not N+1) counts + the viewer's own status
 * for a set of events — what a feed of inline-actionable cards needs, since
 * each one would otherwise cost 4 separate queries.
 */
export async function getBatchEventStatus(
  eventOccurrenceIds: string[],
  viewerId: string | null,
): Promise<Map<string, BatchEventStatus>> {
  const map = new Map<string, BatchEventStatus>();
  if (eventOccurrenceIds.length === 0) return map;
  const supabase = await createClient();

  const [{ data: savedRows }, { data: attendanceRows }, { data: myAttendanceRows }, { data: mySavedRows }] =
    await Promise.all([
      supabase
        .from("saved_events")
        .select("event_occurrence_id, status")
        .in("event_occurrence_id", eventOccurrenceIds),
      supabase
        .from("attendance")
        .select("event_occurrence_id")
        .eq("attended", true)
        .in("event_occurrence_id", eventOccurrenceIds),
      viewerId
        ? supabase.from("attendance").select("*").eq("user_id", viewerId).in("event_occurrence_id", eventOccurrenceIds)
        : Promise.resolve({ data: [] as AttendanceRow[] }),
      viewerId
        ? supabase
            .from("saved_events")
            .select("*")
            .eq("user_id", viewerId)
            .in("event_occurrence_id", eventOccurrenceIds)
        : Promise.resolve({ data: [] as SavedEventRow[] }),
    ]);

  const interestedCounts = new Map<string, number>();
  const goingCounts = new Map<string, number>();
  for (const row of savedRows ?? []) {
    const counts = row.status === "going" ? goingCounts : interestedCounts;
    counts.set(row.event_occurrence_id, (counts.get(row.event_occurrence_id) ?? 0) + 1);
  }
  const attendedCounts = new Map<string, number>();
  for (const row of attendanceRows ?? []) {
    attendedCounts.set(row.event_occurrence_id, (attendedCounts.get(row.event_occurrence_id) ?? 0) + 1);
  }
  const myAttendanceByEvent = new Map<string, AttendanceRow>();
  for (const row of (myAttendanceRows ?? []) as AttendanceRow[]) {
    myAttendanceByEvent.set(row.event_occurrence_id, row);
  }
  const mySavedByEvent = new Map<string, SavedEventRow>();
  for (const row of (mySavedRows ?? []) as SavedEventRow[]) {
    mySavedByEvent.set(row.event_occurrence_id, row);
  }

  for (const id of eventOccurrenceIds) {
    map.set(id, {
      interestedCount: interestedCounts.get(id) ?? 0,
      goingCount: goingCounts.get(id) ?? 0,
      attendedCount: attendedCounts.get(id) ?? 0,
      myInterestStatus: mySavedByEvent.get(id)?.status ?? null,
      myAttendance: myAttendanceByEvent.get(id) ?? null,
    });
  }
  return map;
}
