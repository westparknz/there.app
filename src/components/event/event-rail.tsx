import { EventCard } from "./event-card";
import type { EventOccurrenceWithDetails } from "@/types/domain";
import type { EventMosaic } from "@/lib/queries/event-media";

export function EventRail({
  title,
  events,
  emptyMessage = "Nothing here yet.",
  mosaicByEventId,
}: {
  title: string;
  events: EventOccurrenceWithDetails[];
  emptyMessage?: string;
  /** Completed events with community photos render as a mosaic instead of a poster. */
  mosaicByEventId?: Map<string, EventMosaic>;
}) {
  return (
    <section className="py-4">
      <h2 className="font-heading mb-3 px-4 text-xl tracking-wide md:px-0">{title}</h2>
      {events.length === 0 ? (
        <p className="px-4 text-sm text-muted-foreground md:px-0">{emptyMessage}</p>
      ) : (
        <div className="flex gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:px-0 [&::-webkit-scrollbar]:hidden">
          {events.map((event) => (
            <EventCard key={event.id} event={event} mosaic={mosaicByEventId?.get(event.id)} />
          ))}
        </div>
      )}
    </section>
  );
}
