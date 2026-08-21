import Image from "next/image";
import Link from "next/link";
import { formatDistanceToNowStrict } from "date-fns";
import type { JustLoggedItem } from "@/types/domain";

function verb(item: JustLoggedItem): React.ReactNode {
  const subject = item.event.performerName ?? item.event.title;
  if (item.favourite_memory && !item.rating && !item.review) {
    return (
      <>
        added a memory from <span className="font-medium text-foreground">{subject}</span>
      </>
    );
  }
  if (item.rating != null) {
    return (
      <>
        rated <span className="font-medium text-foreground">{subject}</span> {item.rating.toFixed(1)}★
      </>
    );
  }
  return (
    <>
      was <span className="font-medium text-brand">THERE</span> at{" "}
      <span className="font-medium text-foreground">{subject}</span>
    </>
  );
}

export function JustLoggedRail({ items }: { items: JustLoggedItem[] }) {
  if (items.length === 0) return null;

  return (
    <section id="just-logged" className="mt-8 border-t border-border pt-6">
      <h2 className="px-4 text-lg font-semibold md:px-[52px]">Just logged</h2>
      <ul className="mt-3 divide-y divide-border px-4 md:px-[52px]">
        {items.map((item) => (
          <li key={item.id} className="py-3">
            <Link href={`/event/${item.event.slug}`} className="flex items-center gap-3 group">
              <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-secondary">
                {item.event.poster_url && (
                  <Image
                    src={item.event.poster_url}
                    alt=""
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">
                  <span className="font-semibold">{item.profile.display_name}</span> {verb(item)}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {item.event.venueName} · {formatDistanceToNowStrict(new Date(item.created_at))} ago
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
