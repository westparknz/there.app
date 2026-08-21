import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StarRating } from "@/components/event/star-rating";
import { formatShortDate } from "@/lib/format";
import type { ReviewWithAuthor } from "@/types/domain";

export function ReviewList({ reviews }: { reviews: ReviewWithAuthor[] }) {
  if (reviews.length === 0) {
    return <p className="text-sm text-muted-foreground">No reviews yet.</p>;
  }

  return (
    <ul className="divide-y divide-border">
      {reviews.map((review) => (
        <li key={review.id} className="flex gap-3 py-5">
          <Link href={`/profile/${review.profiles.username}`} className="shrink-0">
            <Avatar className="size-9">
              <AvatarImage src={review.profiles.avatar_url ?? undefined} alt="" />
              <AvatarFallback>{review.profiles.display_name.slice(0, 1)}</AvatarFallback>
            </Avatar>
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Link href={`/profile/${review.profiles.username}`} className="text-sm font-semibold hover:text-brand">
                {review.profiles.display_name}
              </Link>
              {review.rating != null && <StarRating value={review.rating} size="sm" />}
              <span className="text-xs text-muted-foreground">{formatShortDate(review.created_at)}</span>
            </div>
            <p className="mt-1.5 max-w-[62ch] leading-relaxed whitespace-pre-wrap text-foreground">
              {review.review}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
