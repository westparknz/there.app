"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { StarRating } from "@/components/event/star-rating";
import { deleteAttendanceAction, logAttendanceAction } from "@/lib/actions/attendance";
import type { AttendanceRow } from "@/lib/queries/attendance";

export function AttendanceModal({
  eventOccurrenceId,
  eventTitle,
  existing,
  triggerLabel,
  triggerVariant = "default",
  triggerClassName,
}: {
  eventOccurrenceId: string;
  eventTitle: string;
  existing: AttendanceRow | null;
  triggerLabel: React.ReactNode;
  triggerVariant?: React.ComponentProps<typeof Button>["variant"];
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState<number | null>(existing?.rating ?? null);
  const [isPublic, setIsPublic] = useState(existing?.is_public ?? true);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [deletePending, startDeleteTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await logAttendanceAction(undefined, formData);
      if (result?.error) {
        setError(result.error);
        return;
      }
      toast.success(existing ? "Your entry was updated" : "You were THERE");
      setOpen(false);
    });
  }

  function handleDelete() {
    startDeleteTransition(async () => {
      const formData = new FormData();
      formData.set("event_occurrence_id", eventOccurrenceId);
      const result = await deleteAttendanceAction(undefined, formData);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Removed from your diary");
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant={triggerVariant} className={triggerClassName} />}>
        {triggerLabel}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>I was THERE</DialogTitle>
          <DialogDescription className="text-base font-semibold text-foreground">
            {eventTitle}
          </DialogDescription>
        </DialogHeader>

        <form action={handleSubmit} className="space-y-5">
          <input type="hidden" name="event_occurrence_id" value={eventOccurrenceId} />
          <input type="hidden" name="rating" value={rating ?? ""} />

          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">Rating — optional</Label>
            <StarRating value={rating} onChange={setRating} size="lg" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="review" className="text-sm text-muted-foreground">
              Review — what did you think?
            </Label>
            <Textarea
              id="review"
              name="review"
              maxLength={2000}
              defaultValue={existing?.review ?? ""}
              placeholder="What did you think?"
              rows={3}
            />
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            <Label htmlFor="favourite_memory" className="text-sm text-muted-foreground">
              Favourite memory — optional, what do you want to remember?
            </Label>
            <Textarea
              id="favourite_memory"
              name="favourite_memory"
              maxLength={600}
              defaultValue={existing?.favourite_memory ?? ""}
              placeholder="A moment, who you were with, the thing you'll still be talking about in ten years…"
              rows={2}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg bg-secondary px-3 py-2.5">
            <div>
              <Label htmlFor="is_public" className="text-sm">
                Share to activity feed
              </Label>
              <p className="text-xs text-muted-foreground">
                Friends can see this in Activity and on your public diary.
              </p>
            </div>
            <Switch
              id="is_public"
              name="is_public"
              checked={isPublic}
              onCheckedChange={setIsPublic}
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <DialogFooter className="items-center sm:justify-between">
            {existing ? (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive hover:text-destructive"
                disabled={deletePending}
                onClick={handleDelete}
              >
                <Trash2 className="size-3.5" />
                Remove
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : existing ? "Update" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
