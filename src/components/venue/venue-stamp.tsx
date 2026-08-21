import Link from "next/link";
import { MapPin } from "lucide-react";
import { formatShortDate } from "@/lib/format";
import type { VenuePassportEntry } from "@/types/domain";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((w) => /[a-zA-Z]/.test(w[0]))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

/**
 * A generated "stamp" for one venue — no per-venue artwork, just typography,
 * a dashed collectible-style border, and the venue's initials.
 */
export function VenueStamp({ entry }: { entry: VenuePassportEntry }) {
  return (
    <Link
      href={`/venue/${entry.venue.slug}`}
      className="group flex flex-col items-center gap-2 text-center"
    >
      <div className="relative flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-brand/40 bg-card p-3 transition-colors group-hover:border-brand">
        <span className="font-heading text-3xl tracking-wide text-brand">
          {initials(entry.venue.name)}
        </span>
        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <MapPin className="size-2.5" aria-hidden="true" />
          {entry.venue.city}
        </span>
        {entry.visit_count > 1 && (
          <span className="absolute top-1.5 right-1.5 rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-medium text-brand-foreground">
            ×{entry.visit_count}
          </span>
        )}
      </div>
      <div>
        <p className="line-clamp-1 text-xs font-medium">{entry.venue.name}</p>
        <p className="text-[10px] text-muted-foreground">
          Since {formatShortDate(entry.first_visit)}
        </p>
      </div>
    </Link>
  );
}
