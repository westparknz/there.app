import { Ticket } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { VenueStamp } from "./venue-stamp";
import type { VenuePassportEntry } from "@/types/domain";

export function PassportGrid({ entries }: { entries: VenuePassportEntry[] }) {
  if (entries.length === 0) {
    return (
      <EmptyState
        icon={Ticket}
        title="No stamps yet"
        description="Mark yourself as THERE at a past event to unlock your first venue stamp."
      />
    );
  }

  return (
    <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5">
      {entries.map((entry) => (
        <VenueStamp key={entry.venue.id} entry={entry} />
      ))}
    </div>
  );
}
