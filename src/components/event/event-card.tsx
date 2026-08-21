"use client";

import Image from "next/image";
import Link from "next/link";
import { Images, MapPin } from "lucide-react";
import { CategoryBadge } from "@/components/shared/category-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatCount, formatEventDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMediaPreview } from "@/hooks/use-media-preview";
import type { EventOccurrenceWithDetails } from "@/types/domain";
import type { FeedUser } from "@/lib/queries/feed";
import type { EventMosaic } from "@/lib/queries/event-media";

/**
 * A browse card that can come alive: for completed events with attendee
 * content, hovering (desktop) or scrolling one into clear view (mobile)
 * cycles through a relationship-ranked preview instead of sitting static.
 * Cards with no `mosaic` (every upcoming event, and completed ones with no
 * content yet) behave exactly as a plain poster card — no faked motion.
 */
export function EventCard({
  event,
  friends,
  stat,
  className,
  sizes = "224px",
  mosaic,
}: {
  event: EventOccurrenceWithDetails;
  /** Followed friends who are Interested/Going — shown as a small avatar stack on the card. */
  friends?: FeedUser[];
  /** A short social-proof line under the metadata, e.g. "284 interested". */
  stat?: React.ReactNode;
  className?: string;
  sizes?: string;
  /** Ranked attendee content for a completed event — enables the live preview. */
  mosaic?: EventMosaic;
}) {
  const { event_series, venues } = event;
  const { elementRef, activeIndex, activeItem, onMouseEnter, onMouseLeave } = useMediaPreview(mosaic?.items ?? []);

  return (
    <Link
      ref={elementRef as React.RefObject<HTMLAnchorElement>}
      href={`/event/${event.slug}`}
      className={cn("group block w-56 shrink-0 focus-visible:outline-none", className)}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-secondary">
        {activeItem ? (
          activeItem.type === "video" ? (
            <video
              key={activeItem.url}
              src={activeItem.url}
              className="h-full w-full object-cover"
              autoPlay
              muted
              playsInline
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={activeItem.url} src={activeItem.url} alt="" className="h-full w-full object-cover" />
          )
        ) : mosaic && mosaic.items[0] ? (
          // Calm state for a completed event: the top-ranked submission, static.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mosaic.items[0].url} alt="" className="h-full w-full object-cover" />
        ) : (
          event_series.poster_url && (
            <Image
              src={event_series.poster_url}
              alt=""
              fill
              sizes={sizes}
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          )
        )}

        {activeIndex != null && mosaic && mosaic.items.length > 1 && (
          <div className="absolute inset-x-1.5 top-1.5 flex gap-1">
            {mosaic.items.map((_, i) => (
              <span
                key={i}
                className={cn(
                  "h-0.5 flex-1 rounded-full bg-white/30",
                  i === activeIndex % mosaic.items.length && "bg-white",
                )}
              />
            ))}
          </div>
        )}

        <div className="absolute top-2 left-2">
          <CategoryBadge category={event_series.category} />
        </div>
        {event.source_type === "community_submitted" && (
          <div className="absolute top-2 right-2 rounded-full bg-brand px-2 py-0.5 text-[10px] font-medium text-brand-foreground">
            Community
          </div>
        )}
        {mosaic && mosaic.contentCount > 1 && (
          <div className="absolute right-2 bottom-2 flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white">
            <Images className="size-3" aria-hidden="true" />
            {mosaic.contentCount}
          </div>
        )}
        {friends && friends.length > 0 && (
          <div className="absolute bottom-2 left-2 flex -space-x-1.5">
            {friends.slice(0, 3).map((f) => (
              <Avatar key={f.username} className="size-6 border-2 border-white">
                <AvatarImage src={f.avatar_url ?? undefined} alt="" />
                <AvatarFallback className="text-[9px]">{f.display_name.slice(0, 1)}</AvatarFallback>
              </Avatar>
            ))}
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-8">
          {mosaic ? (
            <>
              <p className="text-sm font-medium text-white">
                {mosaic.topContributorName
                  ? `${mosaic.topContributorName} was THERE`
                  : `${formatCount(mosaic.attendedCount, "person", "people")} were THERE`}
              </p>
              <p className="text-xs text-white/70">See the night →</p>
            </>
          ) : (
            <p className="line-clamp-1 text-sm font-medium text-white">{event_series.title}</p>
          )}
        </div>
      </div>
      <div className="mt-2 space-y-0.5">
        <p className="line-clamp-1 text-sm font-medium group-hover:text-brand">
          {event_series.performers?.name ?? event_series.title}
        </p>
        <p className="line-clamp-1 flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3 shrink-0" aria-hidden="true" />
          {venues.name}
        </p>
        <p className="text-xs text-muted-foreground">{formatEventDateTime(event.start_datetime)}</p>
        {stat && <p className="text-xs font-medium text-brand">{stat}</p>}
      </div>
    </Link>
  );
}
