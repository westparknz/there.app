import type { Metadata } from "next";
import { listPerformers } from "@/lib/queries/performers";
import { listVenues } from "@/lib/queries/venues";
import { EventForm } from "@/components/admin/event-form";

export const metadata: Metadata = { title: "Admin · Create event" };

export default async function NewEventPage() {
  const [performers, venues] = await Promise.all([listPerformers(), listVenues()]);

  return (
    <div className="max-w-lg">
      <h1 className="font-heading text-2xl tracking-wide">Create event</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Creates a new event series with one occurrence. To add another date for the same show,
        create it again and pick the same performer.
      </p>
      <div className="mt-4">
        <EventForm performers={performers} venues={venues} />
      </div>
    </div>
  );
}
