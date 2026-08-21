import Image from "next/image";
import Link from "next/link";
import type { Venue } from "@/lib/queries/venues";

export function VenueCard({ venue }: { venue: Venue }) {
  return (
    <Link href={`/venue/${venue.slug}`} className="group block w-44 shrink-0 focus-visible:outline-none">
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-secondary">
        {venue.image_url && (
          <Image
            src={venue.image_url}
            alt=""
            fill
            sizes="176px"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-8">
          <p className="line-clamp-1 text-sm font-medium text-white">{venue.name}</p>
        </div>
      </div>
      <p className="mt-2 line-clamp-1 text-xs text-muted-foreground">{venue.city}</p>
    </Link>
  );
}
