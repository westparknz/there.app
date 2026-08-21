"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { track } from "@/lib/analytics/track";
import type { SavedEventStatus } from "@/types/database";

export type SavedActionState = { error?: string; success?: boolean } | undefined;

async function revalidateForInterest(eventOccurrenceId: string) {
  const supabase = await createClient();
  const { data: event } = await supabase
    .from("event_occurrences")
    .select("slug")
    .eq("id", eventOccurrenceId)
    .maybeSingle();
  if (event) revalidatePath(`/event/${event.slug}`);
  revalidatePath("/home");
  revalidatePath("/saved");
  revalidatePath("/discover");
}

/** Sets the signed-in user's lifecycle stage for an upcoming event: interested or going. */
export async function setInterestStatusAction(
  _prevState: SavedActionState,
  formData: FormData,
): Promise<SavedActionState> {
  const eventOccurrenceId = formData.get("event_occurrence_id");
  const status = formData.get("status") as SavedEventStatus | null;
  if (typeof eventOccurrenceId !== "string" || (status !== "interested" && status !== "going")) {
    return { error: "Invalid request." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be logged in." };

  const { error } = await supabase.from("saved_events").upsert(
    { user_id: user.id, event_occurrence_id: eventOccurrenceId, status },
    { onConflict: "user_id,event_occurrence_id" },
  );
  if (error) return { error: "Couldn't update. Try again." };

  await track(status === "going" ? "event_marked_going" : "event_interest_added", {
    event_occurrence_id: eventOccurrenceId,
  });
  await revalidateForInterest(eventOccurrenceId);
  return { success: true };
}

export async function removeInterestAction(
  _prevState: SavedActionState,
  formData: FormData,
): Promise<SavedActionState> {
  const eventOccurrenceId = formData.get("event_occurrence_id");
  if (typeof eventOccurrenceId !== "string") return { error: "Invalid request." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be logged in." };

  const { error } = await supabase
    .from("saved_events")
    .delete()
    .eq("user_id", user.id)
    .eq("event_occurrence_id", eventOccurrenceId);
  if (error) return { error: "Couldn't update. Try again." };

  await revalidateForInterest(eventOccurrenceId);
  return { success: true };
}
