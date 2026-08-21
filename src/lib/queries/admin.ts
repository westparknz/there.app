import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database, EventRequestStatus } from "@/types/database";

export type EventRequest = Database["public"]["Tables"]["event_requests"]["Row"];

export async function getPendingRequestCount(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("event_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  return count ?? 0;
}

export async function getRequests(status?: EventRequestStatus): Promise<EventRequest[]> {
  const supabase = await createClient();
  let query = supabase.from("event_requests").select("*").order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);
  const { data } = await query;
  return data ?? [];
}

export async function getRequestById(id: string): Promise<EventRequest | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("event_requests").select("*").eq("id", id).maybeSingle();
  return data;
}

export interface AdminEventRow {
  id: string;
  slug: string;
  start_datetime: string;
  status: string;
  source_type: string;
  event_series: { title: string };
  venues: { name: string };
}

export async function listAllEvents(): Promise<AdminEventRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("event_occurrences")
    .select("id, slug, start_datetime, status, source_type, event_series ( title ), venues ( name )")
    .order("start_datetime", { ascending: false });
  return (data ?? []) as unknown as AdminEventRow[];
}

export async function getEventForEdit(occurrenceId: string) {
  const supabase = await createClient();
  const { data: raw } = await supabase
    .from("event_occurrences")
    .select(
      `id, slug, start_datetime, status, source_type, ticket_url, venue_id,
       event_series ( id, title, description, poster_url, category, performer_id )`,
    )
    .eq("id", occurrenceId)
    .maybeSingle();
  if (!raw) return null;

  const data = raw as unknown as {
    id: string;
    slug: string;
    start_datetime: string;
    status: string;
    source_type: string;
    ticket_url: string | null;
    venue_id: string;
    event_series: {
      id: string;
      title: string;
      description: string | null;
      poster_url: string | null;
      category: string;
      performer_id: string | null;
    };
  };
  const series = data.event_series;

  return {
    id: data.id,
    slug: data.slug,
    start_datetime: data.start_datetime,
    status: data.status,
    source_type: data.source_type,
    ticket_url: data.ticket_url,
    venue_id: data.venue_id,
    event_series_id: series.id,
    title: series.title,
    description: series.description,
    poster_url: series.poster_url,
    category: series.category,
    performer_id: series.performer_id,
  };
}
