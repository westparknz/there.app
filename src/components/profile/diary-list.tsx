import Link from "next/link";
import Image from "next/image";
import { MessageSquare, Lock } from "lucide-react";
import { StarRating } from "@/components/event/star-rating";
import { EmptyState } from "@/components/shared/empty-state";
import { formatShortDate } from "@/lib/format";
import { BookOpen } from "lucide-react";
import type { DiaryEntry } from "@/types/domain";

export function DiaryList({
  entries,
  isOwner,
  emptyTitle = "No entries yet",
  emptyDescription,
}: {
  entries: DiaryEntry[];
  isOwner: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (entries.length === 0) {
    return <EmptyState icon={BookOpen} title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <ul className="divide-y divide-border">
      {entries.map((entry) => {
        const { event_series, venues, start_datetime, slug } = entry.event_occurrences;
        return (
          <li key={entry.id}>
            <Link
              href={`/event/${slug}`}
              className="flex items-center gap-3 py-3 hover:bg-secondary/40"
            >
              <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-secondary">
                {event_series.poster_url && (
                  <Image src={event_series.poster_url} alt="" fill sizes="48px" className="object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-medium">{event_series.title}</p>
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {event_series.performers?.name ? `${event_series.performers.name} · ` : ""}
                  {venues.name} · {formatShortDate(start_datetime)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {isOwner && !entry.is_public && (
                  <Lock className="size-3.5 text-muted-foreground" aria-label="Private entry" />
                )}
                {entry.review && (
                  <MessageSquare className="size-3.5 text-muted-foreground" aria-label="Has a review" />
                )}
                {entry.rating != null && <StarRating value={entry.rating} size="sm" />}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
