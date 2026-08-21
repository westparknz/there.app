"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Flame, Images, MapPin, Star, Volume2, VolumeX } from "lucide-react";
import { CategoryBadge } from "@/components/shared/category-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EventContentViewer } from "@/components/event/event-content-viewer";
import { useMediaPreview } from "@/hooks/use-media-preview";
import { cn } from "@/lib/utils";
import { formatCount } from "@/lib/format";
import type { MockLivingEvent, MockMoment } from "@/lib/mock/living-events";
import type { EventContentItem } from "@/types/domain";

function toContentItems(event: MockLivingEvent): EventContentItem[] {
  return event.moments.map(
    (m) =>
      ({
        kind: m.type,
        id: m.id,
        url: m.url ?? "",
        text: m.text ?? "",
        caption: null,
        rating: m.rating ?? null,
        created_at: m.createdAt,
        profile: {
          username: m.contributor.username,
          display_name: m.contributor.name,
          avatar_url: m.contributor.avatarUrl,
        },
        attended: true,
        relationship: m.contributor.relationship,
      }) as EventContentItem,
  );
}

/**
 * One tile = one event. Its media area cycles through THAT event's own
 * ranked photo/video moments on hover/viewport-attention (see
 * useMediaPreview) — it never shows another event's content. Clicking
 * opens the same full-screen viewer the real event page uses (which also
 * surfaces this event's reviews/memories), scoped to this event only.
 *
 * Two distinct green signals live here, on purpose: the star beside the
 * title is "Community Pick" (the community loved this), the stamp near the
 * corner badges is "Community Submitted" (the community is why this event
 * exists on THERE at all). An event can carry both, or neither.
 *
 * `reason` / `distanceLabel` / `showTrending` are the tab-specific "why is
 * this here" signals (Friends / Near You / Community).
 */
export function LivingEventTile({
  event,
  reason,
  distanceLabel,
  showTrending = false,
}: {
  event: MockLivingEvent;
  reason?: string | null;
  distanceLabel?: string | null;
  showTrending?: boolean;
}) {
  const visualMoments = useMemo(
    () =>
      event.moments.filter(
        (m): m is MockMoment & { type: "photo" | "video"; url: string } => m.type === "photo" || m.type === "video",
      ),
    [event],
  );
  const { elementRef, activeIndex, activeItem, onMouseEnter, onMouseLeave } = useMediaPreview(visualMoments);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const friendsAttended = event.moments
    .map((m) => m.contributor)
    .filter((c) => c.relationship != null)
    .filter((c, i, arr) => arr.findIndex((x) => x.username === c.username) === i);

  // The calm/static cover is whichever piece of this event's own media got
  // the most engagement — photo or video, decided per event rather than
  // defaulting to photo. Hovering still cycles through every visual moment
  // in true relationship rank order: the cover is "what this event looked
  // like at its best," the active preview is "what my people thought of it."
  const mostEngaged = useMemo(
    () => [...visualMoments].sort((a, b) => b.engagement - a.engagement)[0],
    [visualMoments],
  );
  const cover = activeItem ?? mostEngaged;
  const isCoverPlaying = activeItem != null && activeItem.type === "video";

  // Three media states, not two: a photo is static; an active video plays
  // as a silent looping preview by default (isCoverPlaying, always muted
  // here) and only becomes a genuine "video with sound" once someone
  // deliberately turns it on — hover alone never earns audio. Resetting on
  // the item change happens during render (React's documented pattern for
  // this), not in an effect, so switching moments never leaves stale sound.
  const [soundOn, setSoundOn] = useState(false);
  const [soundResetKey, setSoundResetKey] = useState(activeItem?.id);
  if (activeItem?.id !== soundResetKey) {
    setSoundResetKey(activeItem?.id);
    setSoundOn(false);
  }

  const friendNames = friendsAttended.slice(0, 2).map((f) => f.name.split(" ")[0]);
  const friendOverflow = friendsAttended.length - friendNames.length;
  const attendanceLine =
    friendsAttended.length === 0
      ? null
      : `${friendNames.join(", ")}${friendOverflow > 0 ? ` + ${friendOverflow} friend${friendOverflow > 1 ? "s" : ""}` : ""} were THERE`;

  return (
    <div
      ref={elementRef as React.RefObject<HTMLDivElement>}
      className={cn("group relative mb-3 break-inside-avoid overflow-hidden rounded-xl bg-secondary sm:mb-4", event.aspect)}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <button
        type="button"
        className="absolute inset-0 block h-full w-full focus-visible:outline-none"
        onClick={() => setViewerIndex(0)}
        aria-label={`See moments from ${event.title}`}
      >
        {cover?.type === "video" ? (
          <video
            key={cover.url}
            src={cover.url}
            className="h-full w-full object-cover"
            autoPlay={isCoverPlaying}
            muted={!soundOn}
            loop={!isCoverPlaying}
            playsInline
            preload="metadata"
          />
        ) : cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={cover.url} src={cover.url} alt="" className="h-full w-full object-cover" />
        ) : null}
      </button>

      {activeIndex != null && visualMoments.length > 1 && (
        <div className="pointer-events-none absolute inset-x-2 top-2 flex gap-1">
          {visualMoments.map((_, i) => (
            <span
              key={i}
              className={cn(
                "h-0.5 flex-1 rounded-full bg-white/30",
                i === activeIndex % visualMoments.length && "bg-white",
              )}
            />
          ))}
        </div>
      )}

      <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-1.5">
        <CategoryBadge category={event.category} />
        {showTrending && event.trending && (
          <span className="flex items-center gap-0.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-medium text-brand-foreground">
            <Flame className="size-3" aria-hidden="true" />
            Trending
          </span>
        )}
      </div>

      <div className="pointer-events-none absolute top-2 right-2 flex flex-col items-end gap-1">
        {event.communitySubmitted && (
          <span className="rounded-full bg-community px-2 py-0.5 text-[10px] font-medium text-community-foreground">
            Community Submitted
          </span>
        )}
        {event.moments.length > 1 && (
          <span className="flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white">
            <Images className="size-3" aria-hidden="true" />
            {event.moments.length}
          </span>
        )}
        {distanceLabel && (
          <span className="flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white">
            <MapPin className="size-3" aria-hidden="true" />
            {distanceLabel}
          </span>
        )}
        {isCoverPlaying && (
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            aria-label={soundOn ? "Mute" : "Turn on sound — activate this video"}
            title={soundOn ? "Mute" : "Turn on sound"}
            className="pointer-events-auto flex size-6 items-center justify-center rounded-full bg-black/55 text-white"
          >
            {soundOn ? <Volume2 className="size-3.5" aria-hidden="true" /> : <VolumeX className="size-3.5" aria-hidden="true" />}
          </button>
        )}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-3 pt-10">
        <p className="flex items-center gap-1 text-sm font-semibold text-balance text-white">
          {event.title}
          {event.communityPick && (
            <button
              type="button"
              title="Community Pick — popular with the THERE community"
              aria-label="Community Pick — popular with the THERE community"
              className="pointer-events-auto shrink-0"
              onClick={() => toast("Community Pick — popular with the THERE community.")}
            >
              <Star className="size-3.5 fill-community text-community" />
            </button>
          )}
        </p>
        <p className="text-xs text-white/70">{event.venue}</p>

        <div className="mt-1.5 flex items-center gap-1 text-xs font-medium text-white">
          <Star className="size-3 fill-white text-white" aria-hidden="true" />
          {event.avgRating.toFixed(1)} · {formatCount(event.ratingCount, "rating")}
        </div>
        <p className="text-xs font-medium text-white">
          {formatCount(event.attendedCount, "person", "people")} were THERE
        </p>

        {friendsAttended.length > 0 && (
          <div className="mt-1.5 flex items-center gap-1.5">
            <div className="flex -space-x-2">
              {friendsAttended.slice(0, 3).map((f) => (
                <Avatar key={f.username} className="size-5 border-2 border-white/80">
                  <AvatarImage src={f.avatarUrl} alt="" />
                  <AvatarFallback className="text-[8px]">{f.name.slice(0, 1)}</AvatarFallback>
                </Avatar>
              ))}
              {friendsAttended.length > 3 && (
                <span className="flex size-5 items-center justify-center rounded-full border-2 border-white/80 bg-black/60 text-[8px] font-semibold text-white">
                  +{friendsAttended.length - 3}
                </span>
              )}
            </div>
            <p className="text-[11px] text-white/70">{reason ?? attendanceLine}</p>
          </div>
        )}

        <button
          type="button"
          className="pointer-events-auto mt-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/25"
          onClick={() =>
            toast("This is a preview tile — real events will support logging attendance here.")
          }
        >
          I was THERE
        </button>
      </div>

      {viewerIndex != null && (
        <EventContentViewer
          items={toContentItems(event)}
          initialIndex={viewerIndex}
          eventTitle={event.title}
          onClose={() => setViewerIndex(null)}
        />
      )}
    </div>
  );
}
