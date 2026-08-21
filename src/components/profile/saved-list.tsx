import Link from "next/link";
import Image from "next/image";
import { Bookmark } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { formatEventDateTime } from "@/lib/format";
import type { SavedEventEntry } from "@/types/domain";

const STATUS_LABEL: Record<"interested" | "going" | "attended", string> = {
  interested: "Interested",
  going: "Going",
  attended: "Were THERE",
};

export function SavedList({
  entries,
  attendedOccurrenceIds,
}: {
  entries: SavedEventEntry[];
  attendedOccurrenceIds: Set<string>;
}) {
  if (entries.length === 0) {
    return (
      <EmptyState
        icon={Bookmark}
        title="Nothing here yet"
        description="Mark yourself Interested or Going on an upcoming event to keep track of what's next."
      />
    );
  }

  return (
    <ul className="divide-y divide-border border-t border-border">
      {entries.map((entry) => {
        const { event_series, venues, start_datetime, slug, id } = entry.event_occurrences;
        const status = attendedOccurrenceIds.has(id) ? "attended" : entry.status;
        return (
          <li key={entry.id}>
            <Link href={`/event/${slug}`} className="flex items-center gap-3 py-3 hover:bg-secondary/40">
              <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-secondary">
                {event_series.poster_url && (
                  <Image src={event_series.poster_url} alt="" fill sizes="48px" className="object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-medium">{event_series.title}</p>
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {venues.name} · {formatEventDateTime(start_datetime)}
                </p>
              </div>
              <Badge variant={status === "attended" ? "default" : "outline"} className="shrink-0">
                {STATUS_LABEL[status]}
              </Badge>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
