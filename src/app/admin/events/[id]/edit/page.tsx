import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEventForEdit } from "@/lib/queries/admin";
import { listPerformers } from "@/lib/queries/performers";
import { listVenues } from "@/lib/queries/venues";
import { EventForm } from "@/components/admin/event-form";

export const metadata: Metadata = { title: "Admin · Edit event" };

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [event, performers, venues] = await Promise.all([
    getEventForEdit(id),
    listPerformers(),
    listVenues(),
  ]);
  if (!event) notFound();

  return (
    <div className="max-w-lg">
      <h1 className="font-heading text-2xl tracking-wide">Edit {event.title}</h1>
      <div className="mt-4">
        <EventForm performers={performers} venues={venues} event={event} />
      </div>
    </div>
  );
}
