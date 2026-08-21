"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { track } from "@/lib/analytics/track";

export type AttendanceActionState = { error?: string; success?: boolean } | undefined;

const attendanceSchema = z.object({
  event_occurrence_id: z.uuid(),
  rating: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : undefined))
    .refine((v) => v === undefined || (v >= 0.5 && v <= 5 && (v * 2) % 1 === 0), {
      error: "Rating must be between 0.5 and 5 in half-star steps.",
    }),
  review: z.string().trim().max(2000).optional(),
  favourite_memory: z.string().trim().max(600).optional(),
  is_public: z.string().optional(),
});

async function revalidateForAttendance(supabase: Awaited<ReturnType<typeof createClient>>, eventOccurrenceId: string, userId: string) {
  const { data: event } = await supabase
    .from("event_occurrences")
    .select("slug")
    .eq("id", eventOccurrenceId)
    .maybeSingle();
  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", userId)
    .maybeSingle();

  if (event) revalidatePath(`/event/${event.slug}`);
  if (profile) revalidatePath(`/profile/${profile.username}`);
  revalidatePath("/home");
  revalidatePath("/passport");
  revalidatePath("/saved");
}

export async function logAttendanceAction(
  _prevState: AttendanceActionState,
  formData: FormData,
): Promise<AttendanceActionState> {
  const parsed = attendanceSchema.safeParse({
    event_occurrence_id: formData.get("event_occurrence_id"),
    rating: formData.get("rating") || undefined,
    review: formData.get("review") || undefined,
    favourite_memory: formData.get("favourite_memory") || undefined,
    is_public: formData.get("is_public") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid details." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be logged in." };

  const { event_occurrence_id, rating, review, favourite_memory, is_public } = parsed.data;

  const { data: event } = await supabase
    .from("event_occurrences")
    .select("venue_id")
    .eq("id", event_occurrence_id)
    .maybeSingle();
  if (!event) return { error: "That event could not be found." };

  const { error } = await supabase.from("attendance").upsert(
    {
      user_id: user.id,
      event_occurrence_id,
      attended: true,
      rating: rating ?? null,
      review: review || null,
      favourite_memory: favourite_memory || null,
      is_public: is_public === "on" || is_public === "true",
    },
    { onConflict: "user_id,event_occurrence_id" },
  );
  if (error) return { error: "Couldn't save your attendance. Try again." };

  await track("attendance_logged", { event_occurrence_id });
  if (rating !== undefined) await track("rating_added", { event_occurrence_id, rating });
  if (review) await track("review_added", { event_occurrence_id });
  if (favourite_memory) await track("memory_added", { event_occurrence_id });

  const { data: visit } = await supabase
    .from("user_venue_visits")
    .select("visit_count")
    .eq("user_id", user.id)
    .eq("venue_id", event.venue_id)
    .maybeSingle();
  if (visit?.visit_count === 1) {
    await track("venue_stamp_unlocked", { venue_id: event.venue_id });
  }

  await revalidateForAttendance(supabase, event_occurrence_id, user.id);
  return { success: true };
}

export async function deleteAttendanceAction(
  _prevState: AttendanceActionState,
  formData: FormData,
): Promise<AttendanceActionState> {
  const eventOccurrenceId = formData.get("event_occurrence_id");
  if (typeof eventOccurrenceId !== "string") return { error: "Invalid request." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be logged in." };

  const { error } = await supabase
    .from("attendance")
    .delete()
    .eq("user_id", user.id)
    .eq("event_occurrence_id", eventOccurrenceId);
  if (error) return { error: "Couldn't remove your attendance. Try again." };

  await revalidateForAttendance(supabase, eventOccurrenceId, user.id);
  return { success: true };
}
