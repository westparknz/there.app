import { BadgeCheck } from "lucide-react";
import type { EventSourceType, VerificationState } from "@/types/database";
import { cn } from "@/lib/utils";

const SOURCE_LABELS: Record<EventSourceType, string> = {
  official_import: "Official import",
  venue_supplied: "Venue supplied",
  performer_supplied: "Performer supplied",
  there_editorial: "THERE editorial",
  community_submitted: "Community Submitted",
  admin_created: "Admin created",
};

/**
 * "Community Submitted" is reserved for events that entered the database
 * because members requested them — see request_supporters / event_requests.
 * It's provenance (how the event got here), independent of `verification`
 * (whether the details have since been fact-checked).
 */
export function SourceBadge({
  source,
  verification = "unverified",
  className,
}: {
  source: EventSourceType;
  verification?: VerificationState;
  className?: string;
}) {
  if (source === "community_submitted") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand",
          className,
        )}
      >
        {verification === "officially_verified" && <BadgeCheck className="size-3.5" aria-hidden="true" />}
        Community Submitted
        {verification === "officially_verified" && <span className="text-brand/80">· Verified</span>}
      </span>
    );
  }

  return (
    <span className={cn("text-xs text-muted-foreground", className)}>{SOURCE_LABELS[source]}</span>
  );
}
