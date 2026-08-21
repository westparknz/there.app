import "server-only";
import { createClient } from "@/lib/supabase/server";

export type AnalyticsEvent =
  | "account_created"
  | "onboarding_completed"
  | "event_viewed"
  | "event_interest_added"
  | "event_marked_going"
  | "attendance_logged"
  | "rating_added"
  | "review_added"
  | "memory_added"
  | "user_followed"
  | "venue_stamp_unlocked"
  | "review_liked"
  | "review_commented"
  | "list_created"
  | "list_published"
  | "list_liked"
  | "list_saved"
  | "list_shared"
  | "event_request_created"
  | "event_request_joined"
  | "community_submitted_event_viewed";

/**
 * Minimal analytics: logs to the console in dev and writes a row to
 * `analytics_events`. Deliberately dumb — swap the body for a call to
 * PostHog/Segment/etc. later without touching call sites, since every
 * tracked action goes through this one function.
 */
export async function track(
  eventName: AnalyticsEvent,
  properties?: Record<string, unknown>,
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (process.env.NODE_ENV !== "production") {
      console.log(`[analytics] ${eventName}`, properties ?? {});
    }

    await supabase.from("analytics_events").insert({
      user_id: user?.id ?? null,
      event_name: eventName,
      properties: properties ?? {},
    });
  } catch (error) {
    console.error(`[analytics] failed to record "${eventName}"`, error);
  }
}
