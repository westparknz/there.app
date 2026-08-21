import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Star, Users } from "lucide-react";
import { getPerformerBySlug, getPerformerStats } from "@/lib/queries/performers";
import { CategoryBadge } from "@/components/shared/category-badge";
import { EventRail } from "@/components/event/event-rail";
import { ReviewList } from "@/components/event/review-list";
import { formatCount, formatRating } from "@/lib/format";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const PERFORMER_TYPE_LABELS: Record<string, string> = {
  individual: "Solo artist",
  band: "Band",
  comedian: "Comedian",
  theatre_company: "Theatre company",
  production: "Production",
  other: "Performer",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const performer = await getPerformerBySlug(slug);
  if (!performer) return { title: "Performer not found" };
  return { title: performer.name, description: performer.bio ?? undefined };
}

export default async function PerformerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const performer = await getPerformerBySlug(slug);
  if (!performer) notFound();

  const stats = await getPerformerStats(performer.id);

  return (
    <article className="mx-auto max-w-3xl pb-16">
      <div className="flex flex-col items-center gap-4 px-4 pt-8 text-center md:px-0">
        <Avatar className="size-24">
          <AvatarImage src={performer.image_url ?? undefined} alt="" />
          <AvatarFallback className="text-2xl">{performer.name.slice(0, 1)}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="font-heading text-3xl tracking-wide">{performer.name}</h1>
          <div className="mt-2 flex items-center justify-center gap-2">
            <CategoryBadge category={performer.primary_category} />
            <span className="text-xs text-muted-foreground">
              {PERFORMER_TYPE_LABELS[performer.performer_type]}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 rounded-xl border border-border bg-card px-4 py-3">
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <Users className="size-4 text-brand" aria-hidden="true" />
            {formatCount(stats.viewerCount, "person", "people")} have been THERE
          </p>
          {stats.averageRating != null && (
            <p className="flex items-center gap-1.5 text-sm">
              <Star className="size-4 fill-brand text-brand" aria-hidden="true" />
              {formatRating(stats.averageRating)} average
            </p>
          )}
        </div>

        {performer.bio && (
          <p className="max-w-xl text-left text-sm whitespace-pre-wrap text-foreground/90">
            {performer.bio}
          </p>
        )}
      </div>

      {(stats.upcomingEvents.length > 0 || stats.pastEvents.length > 0) && (
        <div className="mt-4">
          <EventRail
            title="Upcoming"
            events={stats.upcomingEvents}
            emptyMessage="No upcoming shows announced."
          />
          <EventRail
            title="Past shows"
            events={stats.pastEvents}
            emptyMessage="No past shows logged yet."
          />
        </div>
      )}

      <div className="mt-6 px-4 md:px-0">
        <h2 className="font-heading mb-3 text-lg tracking-wide">Reviews</h2>
        <ReviewList reviews={stats.reviews} />
      </div>
    </article>
  );
}
