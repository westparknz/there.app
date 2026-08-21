import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StarRating } from "@/components/event/star-rating";
import { formatShortDate } from "@/lib/format";
import type { ActivityItem } from "@/lib/queries/feed";

export function ActivityFeedItem({ item }: { item: ActivityItem }) {
  const subject = item.event.performerName ?? item.event.title;

  return (
    <li className="flex gap-3 py-3">
      <Link href={`/profile/${item.user.username}`} className="shrink-0">
        <Avatar className="size-9">
          <AvatarImage src={item.user.avatar_url ?? undefined} alt="" />
          <AvatarFallback>{item.user.display_name.slice(0, 1)}</AvatarFallback>
        </Avatar>
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-sm">
          <Link href={`/profile/${item.user.username}`} className="font-medium hover:text-brand">
            {item.user.display_name}
          </Link>{" "}
          {item.type === "attendance" ? (
            <>
              was{" "}
              <Link href={`/event/${item.event.slug}`} className="font-medium text-brand">
                THERE
              </Link>{" "}
              at{" "}
              <Link href={`/event/${item.event.slug}`} className="hover:text-brand">
                {subject}
              </Link>
              {item.rating != null && "."}
            </>
          ) : (
            <>
              {item.status === "going" ? "is going to" : "saved"}{" "}
              <Link href={`/event/${item.event.slug}`} className="hover:text-brand">
                {subject}
              </Link>
              .
            </>
          )}
        </p>
        {item.type === "attendance" && item.rating != null && (
          <StarRating value={item.rating} size="sm" className="mt-1" />
        )}
        {item.type === "attendance" && item.review && (
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.review}</p>
        )}
        <p className="mt-0.5 text-xs text-muted-foreground">{formatShortDate(item.created_at)}</p>
      </div>
    </li>
  );
}
