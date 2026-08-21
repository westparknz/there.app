"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/actions/require-admin";
import { slugify } from "@/lib/format";
import type { EventCategory, EventStatus, PerformerType } from "@/types/database";

export type AdminActionState = { error?: string; success?: boolean } | undefined;

function str(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim() : "";
}

// --- Performers -------------------------------------------------------

export async function createPerformerAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await requireAdmin())) return { error: "Admins only." };
  const name = str(formData, "name");
  if (!name) return { error: "Enter a name." };

  const db = createAdminClient();
  const { error } = await db.from("performers").insert({
    name,
    slug: slugify(name),
    bio: str(formData, "bio") || null,
    image_url: str(formData, "image_url") || null,
    performer_type: str(formData, "performer_type") as PerformerType,
    primary_category: str(formData, "primary_category") as EventCategory,
  });
  if (error) return { error: "Couldn't create performer (slug may already exist)." };

  revalidatePath("/admin/performers");
  return { success: true };
}

export async function updatePerformerAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await requireAdmin())) return { error: "Admins only." };
  const id = str(formData, "id");
  if (!id) return { error: "Invalid request." };

  const db = createAdminClient();
  const { error } = await db
    .from("performers")
    .update({
      name: str(formData, "name"),
      bio: str(formData, "bio") || null,
      image_url: str(formData, "image_url") || null,
      performer_type: str(formData, "performer_type") as PerformerType,
      primary_category: str(formData, "primary_category") as EventCategory,
    })
    .eq("id", id);
  if (error) return { error: "Couldn't update performer." };

  revalidatePath("/admin/performers");
  return { success: true };
}

// --- Venues -------------------------------------------------------------

export async function createVenueAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await requireAdmin())) return { error: "Admins only." };
  const name = str(formData, "name");
  if (!name) return { error: "Enter a name." };

  const db = createAdminClient();
  const { error } = await db.from("venues").insert({
    name,
    slug: slugify(name),
    description: str(formData, "description") || null,
    address: str(formData, "address") || null,
    city: str(formData, "city") || "Auckland",
    country: str(formData, "country") || "New Zealand",
    image_url: str(formData, "image_url") || null,
  });
  if (error) return { error: "Couldn't create venue (slug may already exist)." };

  revalidatePath("/admin/venues");
  return { success: true };
}

export async function updateVenueAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await requireAdmin())) return { error: "Admins only." };
  const id = str(formData, "id");
  if (!id) return { error: "Invalid request." };

  const db = createAdminClient();
  const { error } = await db
    .from("venues")
    .update({
      name: str(formData, "name"),
      description: str(formData, "description") || null,
      address: str(formData, "address") || null,
      city: str(formData, "city") || "Auckland",
      country: str(formData, "country") || "New Zealand",
      image_url: str(formData, "image_url") || null,
    })
    .eq("id", id);
  if (error) return { error: "Couldn't update venue." };

  revalidatePath("/admin/venues");
  return { success: true };
}

// --- Events ---------------------------------------------------------------

export async function createEventAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await requireAdmin())) return { error: "Admins only." };
  const db = createAdminClient();

  const title = str(formData, "title");
  const category = str(formData, "category") as EventCategory;
  const venueId = str(formData, "venue_id");
  const performerId = str(formData, "performer_id");
  const startDatetime = str(formData, "start_datetime");
  if (!title || !category || !venueId || !startDatetime) {
    return { error: "Title, category, venue, and start date/time are required." };
  }

  const seriesSlug = `${slugify(title)}-${Date.now().toString(36)}`;
  const { data: series, error: seriesError } = await db
    .from("event_series")
    .insert({
      title,
      slug: seriesSlug,
      description: str(formData, "description") || null,
      poster_url: str(formData, "poster_url") || null,
      category,
      performer_id: performerId || null,
    })
    .select("id")
    .single();
  if (seriesError || !series) return { error: "Couldn't create the event series." };

  const { error: occError } = await db.from("event_occurrences").insert({
    slug: `${seriesSlug}-1`,
    event_series_id: series.id,
    venue_id: venueId,
    start_datetime: new Date(startDatetime).toISOString(),
    ticket_url: str(formData, "ticket_url") || null,
    status: (str(formData, "status") || "scheduled") as EventStatus,
    source_type: "admin_created",
  });
  if (occError) return { error: "Couldn't create the event occurrence." };

  revalidatePath("/admin/events");
  redirect("/admin/events");
}

export async function updateEventAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await requireAdmin())) return { error: "Admins only." };
  const occurrenceId = str(formData, "occurrence_id");
  const seriesId = str(formData, "series_id");
  if (!occurrenceId || !seriesId) return { error: "Invalid request." };

  const db = createAdminClient();

  const { error: seriesError } = await db
    .from("event_series")
    .update({
      title: str(formData, "title"),
      description: str(formData, "description") || null,
      poster_url: str(formData, "poster_url") || null,
      category: str(formData, "category") as EventCategory,
    })
    .eq("id", seriesId);
  if (seriesError) return { error: "Couldn't update the event." };

  const { error: occError } = await db
    .from("event_occurrences")
    .update({
      venue_id: str(formData, "venue_id"),
      start_datetime: new Date(str(formData, "start_datetime")).toISOString(),
      ticket_url: str(formData, "ticket_url") || null,
      status: str(formData, "status") as EventStatus,
    })
    .eq("id", occurrenceId);
  if (occError) return { error: "Couldn't update the event occurrence." };

  revalidatePath("/admin/events");
  revalidatePath(`/admin/events/${occurrenceId}/edit`);
  return { success: true };
}
