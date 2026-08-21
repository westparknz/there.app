"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { removeInterestAction, setInterestStatusAction } from "@/lib/actions/saved";
import { AttendanceModal } from "@/components/event/attendance-modal";
import type { AttendanceRow } from "@/lib/queries/attendance";
import type { SavedEventStatus } from "@/types/database";

const SEGMENT_SIZE = {
  default: "px-4 py-2.5 text-sm",
  sm: "px-2 py-1.5 text-xs",
};

/**
 * The full social life of an event in one control: Interested / Going are
 * live toggles before the event; Were THERE takes over after — the same
 * row of buttons, not three different styles. `size="sm"` is for inline use
 * on browse cards (Home, Discover) where the full control would dominate.
 */
export function EventLifecycleStrip({
  eventOccurrenceId,
  eventTitle,
  isPast,
  interestedCount,
  goingCount,
  attendedCount,
  myInterestStatus,
  myAttendance,
  size = "default",
}: {
  eventOccurrenceId: string;
  eventTitle: string;
  isPast: boolean;
  interestedCount: number;
  goingCount: number;
  attendedCount: number;
  myInterestStatus: SavedEventStatus | null;
  myAttendance: AttendanceRow | null;
  size?: "default" | "sm";
}) {
  const segment = cn("flex-1 rounded-full text-center font-medium transition-colors", SEGMENT_SIZE[size]);
  const router = useRouter();
  const [status, setStatus] = useState(myInterestStatus);
  const [pending, startTransition] = useTransition();

  function toggle(next: SavedEventStatus) {
    const formData = new FormData();
    formData.set("event_occurrence_id", eventOccurrenceId);

    startTransition(async () => {
      const isRemoving = status === next;
      const result = isRemoving
        ? await removeInterestAction(undefined, formData)
        : await (async () => {
            formData.set("status", next);
            return setInterestStatusAction(undefined, formData);
          })();

      if (result?.error) {
        toast.error(result.error);
        return;
      }
      setStatus(isRemoving ? null : next);
      router.refresh();
    });
  }

  return (
    <div className="flex gap-2 rounded-full bg-secondary p-1.5">
      <button
        type="button"
        disabled={isPast || pending}
        onClick={() => toggle("interested")}
        aria-pressed={status === "interested"}
        className={cn(
          segment,
          status === "interested" ? "bg-foreground text-background" : "text-foreground hover:bg-background",
          isPast && "cursor-default opacity-40 hover:bg-transparent",
        )}
      >
        Interested · {interestedCount}
      </button>
      <button
        type="button"
        disabled={isPast || pending}
        onClick={() => toggle("going")}
        aria-pressed={status === "going"}
        className={cn(
          segment,
          status === "going" ? "bg-foreground text-background" : "text-foreground hover:bg-background",
          isPast && "cursor-default opacity-40 hover:bg-transparent",
        )}
      >
        Going · {goingCount}
      </button>
      {isPast ? (
        <AttendanceModal
          eventOccurrenceId={eventOccurrenceId}
          eventTitle={eventTitle}
          existing={myAttendance}
          triggerLabel={myAttendance ? "Were THERE ✓" : `Were THERE · ${attendedCount}`}
          triggerVariant="ghost"
          triggerClassName={cn(
            segment,
            "h-auto",
            myAttendance ? "bg-brand text-brand-foreground hover:bg-brand/90" : "hover:bg-background",
          )}
        />
      ) : (
        <span className={cn(segment, "cursor-default text-muted-foreground opacity-40")}>Were THERE</span>
      )}
    </div>
  );
}
