"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Volume2, VolumeX, X } from "lucide-react";
import { formatDistanceToNowStrict } from "date-fns";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StarRating } from "@/components/event/star-rating";
import { Button } from "@/components/ui/button";
import type { EventContentItem } from "@/types/domain";

const SWIPE_THRESHOLD = 60;

/**
 * A full-screen, event-scoped content viewer — swipe vertically through
 * this event's photos/videos/memories/reviews, never anything outside it.
 * Reaching the end shows a fixed end state rather than spilling into an
 * unrelated feed.
 */
export function EventContentViewer({
  items,
  initialIndex,
  eventTitle,
  onClose,
}: {
  items: EventContentItem[];
  initialIndex: number;
  eventTitle: string;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(initialIndex);
  const [muted, setMuted] = useState(true);
  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowUp") goTo(index - 1);
      if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === " ") goTo(index + 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  function goTo(next: number) {
    if (next < 0) return;
    setIndex(Math.min(next, items.length));
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartY.current = e.touches[0].clientY;
  }
  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartY.current == null) return;
    const delta = e.changedTouches[0].clientY - touchStartY.current;
    touchStartY.current = null;
    if (delta < -SWIPE_THRESHOLD) goTo(index + 1);
    else if (delta > SWIPE_THRESHOLD) goTo(index - 1);
  }

  const atEnd = index >= items.length;
  const item = atEnd ? null : items[index];

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black text-white"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      role="dialog"
      aria-modal="true"
      aria-label={`Content from ${eventTitle}`}
    >
      <div className="flex items-center justify-between px-4 py-3">
        <p className="truncate pr-4 text-sm font-medium text-white/90">{eventTitle}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="shrink-0 rounded-full p-1.5 hover:bg-white/10"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className="relative min-h-0 flex-1">
        {item ? (
          <ViewerSlide key={item.id} item={item} muted={muted} onToggleMute={() => setMuted((m) => !m)} />
        ) : (
          <EndPanel eventTitle={eventTitle} onRestart={() => setIndex(0)} onClose={onClose} />
        )}

        <button
          type="button"
          onClick={() => goTo(index - 1)}
          disabled={index <= 0}
          aria-label="Previous"
          className="absolute inset-x-0 top-0 hidden h-16 items-start justify-center pt-2 text-white/60 hover:text-white disabled:opacity-0 sm:flex"
        >
          <ChevronUp className="size-6" />
        </button>
        {!atEnd && (
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Next"
            className="absolute inset-x-0 bottom-0 hidden h-16 items-end justify-center pb-2 text-white/60 hover:text-white sm:flex"
          >
            <ChevronDown className="size-6" />
          </button>
        )}
      </div>
    </div>
  );
}

function ViewerSlide({
  item,
  muted,
  onToggleMute,
}: {
  item: EventContentItem;
  muted: boolean;
  onToggleMute: () => void;
}) {
  if (item.kind === "photo") {
    return (
      <div className="relative flex h-full w-full items-center justify-center">
        {/* Using a plain img here (not next/image) — full-bleed viewer content
            with unknown aspect ratios doesn't benefit from fixed sizes/fill. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.url} alt={item.caption ?? ""} className="max-h-full max-w-full object-contain" />
        <SlideMeta item={item} caption={item.caption} />
      </div>
    );
  }

  if (item.kind === "video") {
    return (
      <div className="relative flex h-full w-full items-center justify-center">
        <video
          src={item.url}
          className="max-h-full max-w-full object-contain"
          autoPlay
          loop
          muted={muted}
          playsInline
        />
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? "Unmute" : "Mute"}
          className="absolute right-4 bottom-28 rounded-full bg-black/50 p-2.5 text-white"
        >
          {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
        </button>
        <SlideMeta item={item} caption={item.caption} />
      </div>
    );
  }

  if (item.kind === "memory") {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-brand/25 via-black to-black px-8 text-center">
        <span className="mb-5 rounded-full bg-brand/20 px-3 py-1 text-xs font-semibold tracking-wide text-brand uppercase">
          Memory
        </span>
        <p className="max-w-md text-xl leading-snug text-balance italic">&ldquo;{item.text}&rdquo;</p>
        <SlideMeta item={item} />
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-black px-8 text-center">
      <span className="mb-4 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-white/80 uppercase">
        Review
      </span>
      {item.rating != null && <StarRating value={item.rating} size="md" className="mb-4 justify-center" />}
      <p className="max-w-md text-lg leading-snug text-balance">{item.text}</p>
      <SlideMeta item={item} />
    </div>
  );
}

function SlideMeta({ item, caption }: { item: EventContentItem; caption?: string | null }) {
  return (
    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pt-12 pb-5">
      <div className="flex items-center gap-2.5">
        <Avatar className="size-8 shrink-0">
          <AvatarImage src={item.profile.avatar_url ?? undefined} alt="" />
          <AvatarFallback>{item.profile.display_name.slice(0, 1)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">
            {item.profile.display_name}
            {item.attended && <span className="ml-1.5 font-normal text-white/60">was THERE</span>}
            {item.relationship === "friend" && <span className="ml-1.5 font-normal text-brand">· Friend</span>}
            {item.relationship === "following" && (
              <span className="ml-1.5 font-normal text-white/60">· Following</span>
            )}
          </p>
          <p className="text-xs text-white/50">{formatDistanceToNowStrict(new Date(item.created_at))} ago</p>
        </div>
      </div>
      {caption && <p className="mt-2.5 text-sm text-white/90">{caption}</p>}
    </div>
  );
}

function EndPanel({
  eventTitle,
  onRestart,
  onClose,
}: {
  eventTitle: string;
  onRestart: () => void;
  onClose: () => void;
}) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-8 text-center">
      <p className="text-lg font-semibold text-balance">That&rsquo;s everything from {eventTitle}</p>
      <p className="text-sm text-white/60">Add a photo, video, memory or review to keep it growing.</p>
      <div className="mt-2 flex gap-3">
        <Button variant="outline" className="border-white/30 text-white hover:bg-white/10" onClick={onRestart}>
          Watch again
        </Button>
        <Button onClick={onClose}>Back to event</Button>
      </div>
    </div>
  );
}
