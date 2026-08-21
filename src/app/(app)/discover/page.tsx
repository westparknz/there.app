import { Suspense } from "react";
import type { Metadata } from "next";
import {
  getCommunitySubmittedEvents,
  getEventsToday,
  getFriendsGoingEvents,
  getNewestEvents,
  getPopularEventsThisWeek,
  searchEvents,
  type EventWhen,
} from "@/lib/queries/events";
import { getEventMediaThumbnails } from "@/lib/queries/event-media";
import { listVenues } from "@/lib/queries/venues";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { getFollowingIds } from "@/lib/queries/feed";
import { DiscoverFilters } from "@/components/discover/discover-filters";
import { EventRail } from "@/components/event/event-rail";
import { EventCard } from "@/components/event/event-card";
import { VenueCard } from "@/components/venue/venue-card";
import { EmptyState } from "@/components/shared/empty-state";
import { formatCount } from "@/lib/format";
import { SearchX } from "lucide-react";
import type { EventCategory } from "@/types/database";

export const metadata: Metadata = { title: "Discover" };

/**
 * Deliberate search/browse — "help me find something," distinct from the
 * homepage's "show me things" social feeds. Real data throughout: this is
 * the surface for someone with an actual question (what's on tonight, what
 * category, which venue), not ambient scrolling.
 */
export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; venue?: string; when?: string }>;
}) {
  const { q, category, venue, when } = await searchParams;
  const venues = await listVenues();
  const hasFilters = Boolean(q || (category && category !== "all") || (venue && venue !== "all"));

  return (
    <div className="pt-6">
      <div className="px-4 md:px-0">
        <h1 className="font-heading text-2xl tracking-wide">Discover</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">Find something to go to.</p>
      </div>
      <div className="mt-4">
        <Suspense>
          <DiscoverFilters venues={venues} />
        </Suspense>
      </div>

      <div className="mt-5">
        {hasFilters || when === "past" ? (
          <FilteredResults
            q={q}
            category={category as EventCategory | "all" | undefined}
            venueSlug={venue !== "all" ? venue : undefined}
            when={(when as EventWhen) ?? "upcoming"}
          />
        ) : (
          <CuratedSections venues={venues} />
        )}
      </div>
    </div>
  );
}

async function FilteredResults({
  q,
  category,
  venueSlug,
  when,
}: {
  q?: string;
  category?: EventCategory | "all";
  venueSlug?: string;
  when: EventWhen;
}) {
  const results = await searchEvents({ q, category, venueSlug, when });

  if (results.length === 0) {
    return (
      <div className="px-4 md:px-0">
        <EmptyState
          icon={SearchX}
          title="No events found"
          description="Try a different search term or clear your filters."
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 px-4 sm:grid-cols-3 md:px-0 lg:grid-cols-4">
      {results.map((event) => (
        <EventCard key={event.id} event={event} className="w-full" sizes="(min-width: 768px) 25vw, 50vw" />
      ))}
    </div>
  );
}

async function CuratedSections({ venues }: { venues: Awaited<ReturnType<typeof listVenues>> }) {
  const profile = await getCurrentProfile();
  const followingIds = profile ? await getFollowingIds(profile.id) : [];

  const [today, popular, friendsGoing, communitySubmitted, newToThere, allUpcoming] = await Promise.all([
    getEventsToday(),
    getPopularEventsThisWeek(),
    getFriendsGoingEvents(followingIds),
    getCommunitySubmittedEvents(),
    getNewestEvents(),
    searchEvents({ when: "upcoming" }),
  ]);

  const completedIds = [...communitySubmitted, ...newToThere]
    .filter((e) => e.status === "completed")
    .map((e) => e.id);
  const mosaicByEventId = await getEventMediaThumbnails(completedIds, profile?.id ?? null);

  const nothingAtAll =
    today.length === 0 &&
    popular.length === 0 &&
    friendsGoing.length === 0 &&
    communitySubmitted.length === 0 &&
    newToThere.length === 0 &&
    allUpcoming.length === 0;

  if (nothingAtAll) {
    return (
      <div className="px-4 md:px-0">
        <EmptyState
          icon={SearchX}
          title="Nothing on THERE yet"
          description="Be the first to request an event, or check back soon."
        />
      </div>
    );
  }

  return (
    <>
      {today.length > 0 && <EventRail title="Tonight in Auckland" events={today} />}

      {popular.length > 0 && (
        <section className="py-4">
          <h2 className="font-heading mb-3 px-4 text-xl tracking-wide md:px-0">Popular this week</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 px-4 sm:grid-cols-3 md:px-0">
            {popular.map(({ event, interestedCount, goingCount, attendedCount }) => (
              <EventCard
                key={event.id}
                event={event}
                className="w-full"
                sizes="(min-width: 768px) 33vw, 50vw"
                stat={
                  attendedCount > 0
                    ? `${formatCount(attendedCount, "person", "people")} were THERE`
                    : `${formatCount(interestedCount + goingCount, "person", "people")} interested`
                }
              />
            ))}
          </div>
        </section>
      )}

      {friendsGoing.length > 0 && (
        <section className="py-4">
          <h2 className="font-heading mb-3 px-4 text-xl tracking-wide md:px-0">Friends are going</h2>
          <div className="flex gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:px-0 [&::-webkit-scrollbar]:hidden">
            {friendsGoing.map(({ event, friends }) => (
              <EventCard key={event.id} event={event} friends={friends} />
            ))}
          </div>
        </section>
      )}

      {communitySubmitted.length > 0 && (
        <EventRail
          title="Community Submitted"
          events={communitySubmitted}
          mosaicByEventId={mosaicByEventId}
        />
      )}

      {newToThere.length > 0 && (
        <EventRail title="New to THERE" events={newToThere} mosaicByEventId={mosaicByEventId} />
      )}

      {venues.length > 0 && (
        <section className="py-4">
          <h2 className="font-heading mb-3 px-4 text-xl tracking-wide md:px-0">Explore Auckland venues</h2>
          <div className="flex gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:px-0 [&::-webkit-scrollbar]:hidden">
            {venues.map((v) => (
              <VenueCard key={v.id} venue={v} />
            ))}
          </div>
        </section>
      )}

      {allUpcoming.length > 0 && (
        <section className="py-4">
          <h2 className="font-heading mb-3 px-4 text-xl tracking-wide md:px-0">All upcoming events</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 px-4 sm:grid-cols-3 md:px-0 lg:grid-cols-4">
            {allUpcoming.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                className="w-full"
                sizes="(min-width: 768px) 25vw, 50vw"
              />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
