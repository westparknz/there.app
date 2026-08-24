import { LivingEventTile } from "@/components/home/living-event-tile";
import { cn } from "@/lib/utils";
import { MOCK_LIVING_EVENTS, type MockLivingEvent } from "@/lib/mock/living-events";

/**
 * True Pinterest-style masonry (CSS multi-column, not a spanning grid) so
 * each column flows independently at its own height — the asymmetric,
 * continuously-scrollable density the layout sketch called for. Reused by
 * the homepage (default event set, full-bleed padding) and Discover's
 * Community/Friends/Near You feeds (their own ranked subsets, and no side
 * padding of its own — the app shell's sidebar already provides the margin).
 */
export function LivingEventMasonry({
  events = MOCK_LIVING_EVENTS,
  getReason,
  getDistanceLabel,
  showTrending = false,
  className,
}: {
  events?: MockLivingEvent[];
  getReason?: (event: MockLivingEvent) => string | null | undefined;
  getDistanceLabel?: (event: MockLivingEvent) => string | null | undefined;
  showTrending?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("columns-1 gap-4 sm:columns-2 md:columns-3 lg:columns-4", className ?? "px-4 md:px-[52px]")}>
      {events.map((event) => (
        <LivingEventTile
          key={event.id}
          event={event}
          reason={getReason?.(event)}
          distanceLabel={getDistanceLabel?.(event)}
          showTrending={showTrending}
        />
      ))}
    </div>
  );
}
