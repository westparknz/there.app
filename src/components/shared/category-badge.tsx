import type { EventCategory } from "@/types/database";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<EventCategory, string> = {
  comedy: "Comedy",
  music: "Music",
  theatre: "Theatre",
};

/** A plain, quiet category pill — matches the app's badge everywhere else. */
export function CategoryBadge({
  category,
  className,
}: {
  category: EventCategory;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-foreground",
        className,
      )}
    >
      {CATEGORY_LABELS[category]}
    </span>
  );
}
