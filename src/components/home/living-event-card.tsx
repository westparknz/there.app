import { EventCard } from "@/components/event/event-card";
import { EventLifecycleStrip } from "@/components/brand/lifecycle-strip";
import type { EventOccurrenceWithDetails } from "@/types/domain";
import type { EventMosaic } from "@/lib/queries/event-media";
import type { AttendanceRow } from "@/lib/queries/attendance";
import type { SavedEventStatus } from "@/types/database";

/**
 * The homepage's core unit: a browse card that also lets you act — mark
 * Interested/Going/Were THERE right here, no click into the event page
 * required. The status control sits below the card's own Link (a sibling,
 * not nested inside it), so acting on it never triggers navigation.
 */
export function LivingEventCard({
  event,
  mosaic,
  isPast,
  interestedCount,
  goingCount,
  attendedCount,
  myInterestStatus,
  myAttendance,
}: {
  event: EventOccurrenceWithDetails;
  mosaic?: EventMosaic;
  isPast: boolean;
  interestedCount: number;
  goingCount: number;
  attendedCount: number;
  myInterestStatus: SavedEventStatus | null;
  myAttendance: AttendanceRow | null;
}) {
  return (
    <div className="w-56 shrink-0">
      <EventCard event={event} mosaic={mosaic} className="w-full" />
      <div className="mt-2">
        <EventLifecycleStrip
          eventOccurrenceId={event.id}
          eventTitle={event.event_series.title}
          isPast={isPast}
          interestedCount={interestedCount}
          goingCount={goingCount}
          attendedCount={attendedCount}
          myInterestStatus={myInterestStatus}
          myAttendance={myAttendance}
          size="sm"
        />
      </div>
    </div>
  );
}
