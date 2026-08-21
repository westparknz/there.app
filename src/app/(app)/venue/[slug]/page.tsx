import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { MapPin, Ticket, Users } from "lucide-react";
import { getVenueBySlug, getVenueStats } from "@/lib/queries/venues";
import { EventRail } from "@/components/event/event-rail";
import { formatCount } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const venue = await getVenueBySlug(slug);
  if (!venue) return { title: "Venue not found" };
  return { title: venue.name, description: venue.description ?? undefined };
}

export default async function VenuePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const venue = await getVenueBySlug(slug);
  if (!venue) notFound();

  const stats = await getVenueStats(venue.id);

  return (
    <article className="mx-auto max-w-3xl pb-16">
      <div className="relative aspect-[16/9] w-full bg-secondary md:aspect-[21/9]">
        {venue.image_url && (
          <Image
            src={venue.image_url}
            alt=""
            fill
            priority
            sizes="(min-width: 768px) 768px, 100vw"
            className="object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/10 to-transparent" />
      </div>

      <div className="relative -mt-8 px-4 md:px-0">
        <h1 className="font-heading text-4xl tracking-wide text-balance">{venue.name}</h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />
          {venue.address ? `${venue.address}, ` : ""}
          {venue.city}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card px-4 py-3">
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <Users className="size-4 text-brand" aria-hidden="true" />
            {formatCount(stats.memberCount, "member")} have been THERE
          </p>
          {stats.myVisitCount > 0 && (
            <p className="flex items-center gap-1.5 text-sm">
              <Ticket className="size-4 text-brand" aria-hidden="true" />
              You&apos;ve been {formatCount(stats.myVisitCount, "time")}
            </p>
          )}
        </div>

        {venue.description && (
          <p className="mt-6 text-sm whitespace-pre-wrap text-foreground/90">
            {venue.description}
          </p>
        )}
      </div>

      <div className="mt-4">
        <EventRail
          title="Upcoming events"
          events={stats.upcomingEvents}
          emptyMessage="No upcoming events announced here yet."
        />
        {stats.mostAttended.length > 0 && (
          <EventRail
            title="Most-attended events"
            events={stats.mostAttended.map((m) => m.event)}
          />
        )}
        <EventRail
          title="Recent events"
          events={stats.recentEvents}
          emptyMessage="No past events logged yet."
        />
      </div>
    </article>
  );
}
