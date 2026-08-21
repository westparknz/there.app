"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/actions/require-admin";
import { track } from "@/lib/analytics/track";
import { eventRequestSchema } from "@/lib/validations/request";
import { slugify } from "@/lib/format";

export type RequestActionState = { error?: string; success?: boolean } | undefined;

export async function submitEventRequestAction(
  _prevState: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  const parsed = eventRequestSchema.safeParse({
    event_title: formData.get("event_title"),
    performer_name: formData.get("performer_name") || undefined,
    venue_name: formData.get("venue_name") || undefined,
    category: formData.get("category"),
    city: formData.get("city") || "Auckland",
    event_date: formData.get("event_date") || undefined,
    event_time: formData.get("event_time") || undefined,
    event_url: formData.get("event_url") || "",
    notes: formData.get("notes") || undefined,
    is_historic: formData.get("is_historic") === "on",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be logged in." };

  const { data: request, error } = await supabase
    .from("event_requests")
    .insert({
      submitted_by: user.id,
      event_title: parsed.data.event_title,
      performer_name: parsed.data.performer_name || null,
      venue_name: parsed.data.venue_name || null,
      category: parsed.data.category,
      city: parsed.data.city,
      event_date: parsed.data.event_date || null,
      event_time: parsed.data.event_time || null,
      event_url: parsed.data.event_url || null,
      notes: parsed.data.notes || null,
      is_historic: parsed.data.is_historic,
    })
    .select("id")
    .single();
  if (error || !request) return { error: "Couldn't submit your request. Try again." };

  // The submitter is automatically the request's first supporter.
  await supabase.from("request_supporters").insert({ request_id: request.id, user_id: user.id });

  await track("event_request_created", { request_id: request.id, is_historic: parsed.data.is_historic });
  revalidatePath("/add");
  return { success: true };
}

export async function rejectRequestAction(
  _prevState: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  const admin = await requireAdmin();
  if (!admin) return { error: "Admins only." };

  const requestId = formData.get("request_id");
  if (typeof requestId !== "string") return { error: "Invalid request." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("event_requests")
    .update({ status: "rejected", reviewed_by: admin.id, reviewed_at: new Date().toISOString() })
    .eq("id", requestId);
  if (error) return { error: "Couldn't update the request." };

  revalidatePath("/admin/requests");
  return { success: true };
}

export async function markDuplicateRequestAction(
  _prevState: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  const admin = await requireAdmin();
  if (!admin) return { error: "Admins only." };

  const requestId = formData.get("request_id");
  if (typeof requestId !== "string") return { error: "Invalid request." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("event_requests")
    .update({ status: "duplicate", reviewed_by: admin.id, reviewed_at: new Date().toISOString() })
    .eq("id", requestId);
  if (error) return { error: "Couldn't update the request." };

  revalidatePath("/admin/requests");
  return { success: true };
}

export interface ApproveEventInput {
  requestId: string;
  eventTitle: string;
  description: string;
  category: "comedy" | "music" | "theatre";
  performerId: string; // existing id, or "" if creating new
  newPerformerName: string;
  venueId: string; // existing id, or "" if creating new
  newVenueName: string;
  startDatetime: string; // ISO
  ticketUrl: string;
  isHistoric: boolean;
}

export async function approveRequestAction(input: ApproveEventInput): Promise<RequestActionState> {
  const admin = await requireAdmin();
  if (!admin) return { error: "Admins only." };

  // Uses the service-role client for the multi-table create, since this
  // spans performers/venues/event_series/event_occurrences in one go and
  // the admin-write RLS policies already gate who can reach this action.
  const db = createAdminClient();

  let performerId = input.performerId || null;
  if (!performerId && input.newPerformerName.trim()) {
    const { data, error } = await db
      .from("performers")
      .insert({
        name: input.newPerformerName.trim(),
        slug: slugify(input.newPerformerName),
        performer_type: "other",
        primary_category: input.category,
      })
      .select("id")
      .single();
    if (error || !data) return { error: "Couldn't create the performer." };
    performerId = data.id;
  }

  let venueId = input.venueId || null;
  if (!venueId && input.newVenueName.trim()) {
    const { data, error } = await db
      .from("venues")
      .insert({
        name: input.newVenueName.trim(),
        slug: slugify(input.newVenueName),
        city: "Auckland",
        country: "New Zealand",
      })
      .select("id")
      .single();
    if (error || !data) return { error: "Couldn't create the venue." };
    venueId = data.id;
  }
  if (!venueId) return { error: "Choose or name a venue." };

  const seriesSlug = `${slugify(input.eventTitle)}-${Date.now().toString(36)}`;
  const { data: series, error: seriesError } = await db
    .from("event_series")
    .insert({
      title: input.eventTitle,
      slug: seriesSlug,
      description: input.description || null,
      category: input.category,
      performer_id: performerId,
    })
    .select("id")
    .single();
  if (seriesError || !series) return { error: "Couldn't create the event." };

  const { data: occurrence, error: occurrenceError } = await db
    .from("event_occurrences")
    .insert({
      slug: `${seriesSlug}-1`,
      event_series_id: series.id,
      venue_id: venueId,
      start_datetime: input.startDatetime,
      city: "Auckland",
      ticket_url: input.ticketUrl || null,
      // A historic event is already in the past by definition — go straight
      // to "completed" rather than the default "scheduled".
      status: input.isHistoric ? "completed" : "scheduled",
      source_type: "community_submitted",
    })
    .select("id")
    .single();
  if (occurrenceError || !occurrence) return { error: "Couldn't create the event occurrence." };

  const { error: updateError } = await db
    .from("event_requests")
    .update({
      status: "approved",
      reviewed_by: admin.id,
      reviewed_at: new Date().toISOString(),
      created_event_occurrence_id: occurrence.id,
    })
    .eq("id", input.requestId);
  if (updateError) return { error: "Event created, but couldn't update the request." };

  await db.from("event_occurrences").update({ community_request_id: input.requestId }).eq("id", occurrence.id);

  revalidatePath("/admin/requests");
  return { success: true };
}
