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
import { createEventAction, updateEventAction } from "@/lib/actions/admin";
import type { Performer } from "@/lib/queries/performers";
import type { Venue } from "@/lib/queries/venues";

export interface EditableEvent {
  id: string;
  event_series_id: string;
  venue_id: string;
  performer_id: string | null;
  title: string;
  description: string | null;
  poster_url: string | null;
  category: string;
  ticket_url: string | null;
  start_datetime: string;
  status: string;
}

function toLocalDatetimeInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EventForm({
  performers,
  venues,
  event,
}: {
  performers: Performer[];
  venues: Venue[];
  event?: EditableEvent;
}) {
  const action = event ? updateEventAction : createEventAction;
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="space-y-4">
      {event && (
        <>
          <input type="hidden" name="occurrence_id" value={event.id} />
          <input type="hidden" name="series_id" value={event.event_series_id} />
        </>
      )}
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" defaultValue={event?.title} required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" rows={3} defaultValue={event?.description ?? ""} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="poster_url">Poster URL</Label>
        <Input id="poster_url" name="poster_url" type="url" defaultValue={event?.poster_url ?? ""} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Category</Label>
          <Select name="category" defaultValue={event?.category ?? "comedy"}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="comedy">Comedy</SelectItem>
              <SelectItem value="music">Music</SelectItem>
              <SelectItem value="theatre">Theatre</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {!event && (
          <div className="space-y-2">
            <Label>Performer</Label>
            <Select name="performer_id">
              <SelectTrigger className="w-full">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                {performers.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
      <div className="space-y-2">
        <Label>Venue</Label>
        <Select name="venue_id" defaultValue={event?.venue_id} required>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Choose a venue" />
          </SelectTrigger>
          <SelectContent>
            {venues.map((v) => (
              <SelectItem key={v.id} value={v.id}>
                {v.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="start_datetime">Date &amp; time</Label>
          <Input
            id="start_datetime"
            name="start_datetime"
            type="datetime-local"
            defaultValue={event ? toLocalDatetimeInput(event.start_datetime) : undefined}
            required
          />
        </div>
        <div className="space-y-2">
          <Label>Status</Label>
          <Select name="status" defaultValue={event?.status ?? "scheduled"}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="postponed">Postponed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="ticket_url">Ticket URL</Label>
        <Input id="ticket_url" name="ticket_url" type="url" defaultValue={event?.ticket_url ?? ""} />
      </div>

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state?.success && <p className="text-sm text-brand">Saved.</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : event ? "Update event" : "Create event"}
      </Button>
    </form>
  );
}
