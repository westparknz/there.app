import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { getEventBySlug, getEventStats } from "@/lib/queries/events";
import { getInterestCounts, getMyEventStatus } from "@/lib/queries/attendance";
import { getEventContent } from "@/lib/queries/event-media";
import { getFollowingIds, getFriendsForEvent } from "@/lib/queries/feed";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { CategoryBadge } from "@/components/shared/category-badge";
import { SourceBadge } from "@/components/shared/source-badge";
import { ShareButton } from "@/components/shared/share-button";
import { FriendsRow } from "@/components/event/friends-row";
import { EventLifecycleStrip } from "@/components/brand/lifecycle-strip";
import { AddFromYourNight } from "@/components/event/add-from-your-night";
import { EventContentSection } from "@/components/event/event-content-grid";
import { formatCount, formatEventDateTime, formatRating } from "@/lib/format";
import { track } from "@/lib/analytics/track";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return { title: "Event not found" };
  return {
    title: event.event_series.title,
    description: event.event_series.description ?? undefined,
  };
}

function TicketAndShare({ event, eventTitle }: { event: { ticket_url: string | null; slug: string }; eventTitle: string }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      {event.ticket_url && (
        <a
          href={event.ticket_url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          Ticket link <ExternalLink className="size-3.5" />
        </a>
      )}
      <ShareButton path={`/event/${event.slug}`} title={eventTitle} />
    </div>
  );
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const isUpcoming = new Date(event.start_datetime) >= new Date() && event.status === "scheduled";
  const viewerProfile = await getCurrentProfile();

  const [stats, myStatus, interestCounts, content] = await Promise.all([
    getEventStats(event.id),
    getMyEventStatus(event.id),
    getInterestCounts(event.id),
    isUpcoming ? Promise.resolve([]) : getEventContent(event.id, viewerProfile?.id ?? null),
  ]);
  const friends = viewerProfile
    ? await getFriendsForEvent(event.id, await getFollowingIds(viewerProfile.id))
    : { attended: [], saved: [] };
  await track("event_viewed", { event_occurrence_id: event.id });
  if (event.source_type === "community_submitted") {
    await track("community_submitted_event_viewed", { event_occurrence_id: event.id });
  }

  const { event_series, venues } = event;

  // Attendee content is the primary visual once it exists — a top-ranked
  // submission replaces the official poster, not just sits below it.
  const heroPhoto = content.find((item) => item.kind === "photo");
  const identityImageUrl = heroPhoto?.url ?? event_series.poster_url;

  const friendsSignal = (friends.attended.length > 0 || friends.saved.length > 0) && (
    <div className="space-y-1.5">
      <FriendsRow label={isUpcoming ? "are going" : "were THERE"} friends={friends.attended} />
      <FriendsRow label="are interested" friends={friends.saved} />
    </div>
  );

  return (
    <article className="mx-auto max-w-2xl px-4 pb-24 pt-6 md:px-6">
      {/* 1. Event identity */}
      <div className="flex gap-4">
        <div className="relative aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-xl bg-secondary sm:w-36">
          {identityImageUrl && (
            <Image
              src={identityImageUrl}
              alt=""
              fill
              priority
              sizes="144px"
              className="object-cover"
            />
          )}
          <div className="absolute top-1.5 left-1.5">
            <CategoryBadge category={event_series.category} className="px-2 py-0.5 text-[10px]" />
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="text-xl leading-tight font-bold text-balance sm:text-2xl">
            {event_series.title}
          </h1>
          {event_series.performers && (
            <Link
              href={`/performer/${event_series.performers.slug}`}
              className="mt-0.5 inline-block text-sm text-muted-foreground hover:text-brand"
            >
              {event_series.performers.name}
            </Link>
          )}
          <p className="mt-1.5 text-sm text-muted-foreground">
            {formatEventDateTime(event.start_datetime)}
            <br />
            <Link href={`/venue/${venues.slug}`} className="hover:text-foreground">
              {venues.name}
            </Link>
            , {venues.city}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {event.source_type === "community_submitted" && (
              <SourceBadge source={event.source_type} verification={event.verification_state} />
            )}
          </div>
        </div>
      </div>

      {isUpcoming ? (
        <>
          {/* Before the event: anticipation — status, friends, details. Nothing to consume yet. */}
          <div className="mt-4">
            <EventLifecycleStrip
              eventOccurrenceId={event.id}
              eventTitle={event_series.title}
              isPast={false}
              interestedCount={interestCounts.interested}
              goingCount={interestCounts.going}
              attendedCount={stats.attendedCount}
              myInterestStatus={myStatus.saved?.status ?? null}
              myAttendance={myStatus.attendance}
            />
          </div>

          {friendsSignal && <div className="mt-3">{friendsSignal}</div>}

          <div className="mt-4">
            <TicketAndShare event={event} eventTitle={event_series.title} />
          </div>

          {event_series.description && (
            <p className="mt-6 leading-relaxed whitespace-pre-wrap text-foreground">
              {event_series.description}
            </p>
          )}
        </>
      ) : (
        <>
          {/* 2. "X were THERE" is the emotional centre — the status control
              that produces it sits right underneath, not off in a strip above. */}
          <div className="mt-5 border-t border-border pt-5">
            <p className="text-2xl font-bold text-balance">
              {stats.attendedCount > 0
                ? `${formatCount(stats.attendedCount, "person", "people")} ${
                    stats.attendedCount === 1 ? "was" : "were"
                  } THERE`
                : "No one's logged this one yet"}
            </p>
            {stats.ratingCount > 0 && (
              <p className="mt-0.5 text-sm text-muted-foreground">
                {formatRating(stats.averageRating)}★ average · {formatCount(stats.ratingCount, "rating")}
              </p>
            )}
            <div className="mt-3">
              <EventLifecycleStrip
                eventOccurrenceId={event.id}
                eventTitle={event_series.title}
                isPast={true}
                interestedCount={interestCounts.interested}
                goingCount={interestCounts.going}
                attendedCount={stats.attendedCount}
                myInterestStatus={myStatus.saved?.status ?? null}
                myAttendance={myStatus.attendance}
              />
            </div>
          </div>

          {/* 3. Friend / social attendance signal */}
          {friendsSignal && <div className="mt-4">{friendsSignal}</div>}

          {/* 4. Add from your night */}
          <div className="mt-5">
            <AddFromYourNight
              eventOccurrenceId={event.id}
              eventTitle={event_series.title}
              existing={myStatus.attendance}
            />
          </div>

          {/* 5. Content mosaic — the dominant visual element once it exists. */}
          {content.length > 0 ? (
            <div className="mt-5">
              <EventContentSection items={content} eventTitle={event_series.title} />
            </div>
          ) : (
            <div className="mt-5">
              {event_series.poster_url && (
                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-secondary">
                  <Image
                    src={event_series.poster_url}
                    alt=""
                    fill
                    sizes="(min-width: 672px) 640px, 100vw"
                    className="object-cover"
                  />
                </div>
              )}
              <p className="mt-3 text-sm text-muted-foreground">
                Nothing added yet — be the first to add something from this night.
              </p>
            </div>
          )}

          {/* 7. Secondary event details — present, never dominant. */}
          <div className="mt-6 border-t border-border pt-4">
            <TicketAndShare event={event} eventTitle={event_series.title} />
          </div>

          {event_series.description && (
            <p className="mt-6 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
              {event_series.description}
            </p>
          )}
        </>
      )}
    </article>
  );
}
