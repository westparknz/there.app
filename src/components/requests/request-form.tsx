"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { submitEventRequestAction } from "@/lib/actions/requests";

export function RequestForm({ onSubmitted }: { onSubmitted?: () => void }) {
  const [state, formAction, pending] = useActionState(submitEventRequestAction, undefined);

  if (state?.success) {
    return (
      <div className="rounded-xl border border-brand/30 bg-brand/5 p-4 text-center">
        <p className="font-medium text-brand">Event requested</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Thanks — an admin will review it soon. Approved events show a &ldquo;Community
          requested&rdquo; badge.
        </p>
        {onSubmitted && (
          <Button variant="outline" className="mt-3" onClick={onSubmitted}>
            Submit another
          </Button>
        )}
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="event_title">Event title *</Label>
        <Input id="event_title" name="event_title" required maxLength={200} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="performer_name">Performer / production</Label>
          <Input id="performer_name" name="performer_name" maxLength={200} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="category">Category *</Label>
          <Select name="category" required>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Choose one" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="comedy">Comedy</SelectItem>
              <SelectItem value="music">Music</SelectItem>
              <SelectItem value="theatre">Theatre</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="venue_name">Venue</Label>
          <Input id="venue_name" name="venue_name" maxLength={200} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="city">City</Label>
          <Input id="city" name="city" defaultValue="Auckland" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="event_date">Date</Label>
          <Input id="event_date" name="event_date" type="date" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="event_time">Time</Label>
          <Input id="event_time" name="event_time" type="time" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="event_url">Event URL</Label>
        <Input id="event_url" name="event_url" type="url" placeholder="https://…" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" name="notes" maxLength={1000} rows={3} />
      </div>

      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Submitting…" : "Request event"}
      </Button>
    </form>
  );
}
