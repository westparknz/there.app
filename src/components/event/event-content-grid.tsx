"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { StarRating } from "@/components/event/star-rating";
import { EventContentViewer } from "@/components/event/event-content-viewer";
import type { EventContentItem } from "@/types/domain";

const KIND_LABEL: Record<EventContentItem["kind"], string> = {
  photo: "Photos",
  video: "Videos",
  memory: "Memories",
  review: "Reviews",
};

const KIND_ORDER: EventContentItem["kind"][] = ["photo", "video", "memory", "review"];

/**
 * Deterministic (not random-per-render) tile size so photo/video content
 * gets occasional visual variety — a feature tile, a portrait, a
 * landscape — while text-led Memory/Review cards stay a calm, consistent
 * 1x1 so they read as pauses in the rhythm rather than competing for size.
 */
function getTileSpan(kind: EventContentItem["kind"], index: number): string {
  if (kind === "memory" || kind === "review") return "";
  if (index % 9 === 0) return "col-span-2 row-span-2";
  if (index % 5 === 2) return "row-span-2";
  if (index % 7 === 4) return "col-span-2";
  return "";
}

/**
 * The "what was it actually like to be THERE?" grid — photos, videos,
 * memories and reviews as one dense mosaic. Tapping a tile opens the
 * full-screen viewer scoped to whatever's currently filtered, at that
 * tile's position.
 */
export function EventContentSection({
  items,
  eventTitle,
}: {
  items: EventContentItem[];
  eventTitle: string;
}) {
  const [filter, setFilter] = useState<"all" | EventContentItem["kind"]>("all");
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const counts = useMemo(() => {
    const map = new Map<EventContentItem["kind"], number>();
    for (const item of items) map.set(item.kind, (map.get(item.kind) ?? 0) + 1);
    return map;
  }, [items]);

  const availableKinds = KIND_ORDER.filter((k) => (counts.get(k) ?? 0) > 0);
  const filtered = filter === "all" ? items : items.filter((i) => i.kind === filter);

  if (items.length === 0) return null;

  return (
    <div>
      {availableKinds.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-2">
          <FilterPill active={filter === "all"} onClick={() => setFilter("all")}>
            All
          </FilterPill>
          {availableKinds.map((kind) => (
            <FilterPill key={kind} active={filter === kind} onClick={() => setFilter(kind)}>
              {KIND_LABEL[kind]} · {counts.get(kind)}
            </FilterPill>
          ))}
        </div>
      )}

      <div className="grid grid-cols-3 auto-rows-[110px] gap-1 [grid-auto-flow:dense] sm:auto-rows-[130px] sm:gap-1.5">
        {filtered.map((item, i) => (
          <ContentTile
            key={item.id}
            item={item}
            span={getTileSpan(item.kind, i)}
            onOpen={() => setViewerIndex(i)}
          />
        ))}
      </div>

      {viewerIndex != null && (
        <EventContentViewer
          items={filtered}
          initialIndex={viewerIndex}
          eventTitle={eventTitle}
          onClose={() => setViewerIndex(null)}
        />
      )}
    </div>
  );
}

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
        active ? "bg-foreground text-background" : "bg-secondary text-foreground hover:bg-secondary/70",
      )}
    >
      {children}
    </button>
  );
}

function ContentTile({
  item,
  span,
  onOpen,
}: {
  item: EventContentItem;
  span: string;
  onOpen: () => void;
}) {
  if (item.kind === "photo") {
    return (
      <button
        type="button"
        onClick={onOpen}
        className={cn("relative overflow-hidden rounded-md bg-secondary focus-visible:outline-none", span)}
      >
        <Image src={item.url} alt={item.caption ?? ""} fill sizes="33vw" className="object-cover" />
      </button>
    );
  }

  if (item.kind === "video") {
    return (
      <button
        type="button"
        onClick={onOpen}
        className={cn("relative overflow-hidden rounded-md bg-archive focus-visible:outline-none", span)}
      >
        <video
          src={item.url}
          className="h-full w-full object-cover"
          muted
          playsInline
          preload="metadata"
        />
        <span className="absolute top-1.5 right-1.5 rounded-full bg-black/50 p-1">
          <Play className="size-3 fill-white text-white" aria-hidden="true" />
        </span>
        <span className="sr-only">Video from {item.profile.display_name}</span>
      </button>
    );
  }

  if (item.kind === "memory") {
    return (
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "flex flex-col justify-between rounded-md bg-brand/10 p-2.5 text-left focus-visible:outline-none",
          span,
        )}
      >
        <span className="text-[10px] font-semibold tracking-wide text-brand uppercase">Memory</span>
        <p className="line-clamp-4 text-xs leading-snug text-foreground italic">&ldquo;{item.text}&rdquo;</p>
        <p className="truncate text-[11px] font-medium text-muted-foreground">{item.profile.display_name}</p>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "flex flex-col justify-between rounded-md bg-secondary p-2.5 text-left focus-visible:outline-none",
        span,
      )}
    >
      <div>
        <span className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">Review</span>
        {item.rating != null && <StarRating value={item.rating} size="sm" className="mt-1" />}
        <p className="mt-1 line-clamp-3 text-xs leading-snug text-foreground">{item.text}</p>
      </div>
      <p className="truncate text-[11px] font-medium text-muted-foreground">{item.profile.display_name}</p>
    </button>
  );
}
