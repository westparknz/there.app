"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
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
import { approveRequestAction } from "@/lib/actions/requests";
import type { Performer } from "@/lib/queries/performers";
import type { Venue } from "@/lib/queries/venues";
import type { EventRequest } from "@/lib/queries/admin";

const NEW = "__new__";

export function ApproveRequestForm({
  request,
  performers,
  venues,
}: {
  request: EventRequest;
  performers: Performer[];
  venues: Venue[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [performerId, setPerformerId] = useState(NEW);
  const [venueId, setVenueId] = useState(NEW);

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await approveRequestAction({
        requestId: request.id,
        eventTitle: String(formData.get("event_title") ?? ""),
        description: String(formData.get("description") ?? ""),
        category: request.category,
        performerId: performerId === NEW ? "" : performerId,
        newPerformerName: performerId === NEW ? String(formData.get("new_performer_name") ?? "") : "",
        venueId: venueId === NEW ? "" : venueId,
        newVenueName: venueId === NEW ? String(formData.get("new_venue_name") ?? "") : "",
        startDatetime: new Date(String(formData.get("start_datetime") ?? "")).toISOString(),
        ticketUrl: String(formData.get("ticket_url") ?? ""),
        isHistoric: request.is_historic,
      });
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Event created and request approved");
      router.push("/admin/requests");
    });
  }

  const defaultDatetime =
    request.event_date && request.event_time
      ? `${request.event_date}T${request.event_time.slice(0, 5)}`
      : "";

  return (
    <form action={handleSubmit} className="space-y-4">
      {request.is_historic && (
        <p className="rounded-lg border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
          Marked as a historic event — it will be created with status{" "}
          <strong className="text-foreground">completed</strong> instead of scheduled.
        </p>
      )}

      <div className="space-y-2">
        <Label htmlFor="event_title">Event title</Label>
        <Input id="event_title" name="event_title" defaultValue={request.event_title} required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" defaultValue={request.notes ?? ""} rows={3} />
      </div>

      <div className="space-y-2">
        <Label>Performer</Label>
        <Select value={performerId} onValueChange={(v) => setPerformerId(v ?? NEW)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NEW}>
              + New performer{request.performer_name ? `: ${request.performer_name}` : ""}
            </SelectItem>
            {performers.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {performerId === NEW && (
          <Input
            name="new_performer_name"
            placeholder="Performer name"
            defaultValue={request.performer_name ?? ""}
          />
        )}
      </div>

      <div className="space-y-2">
        <Label>Venue</Label>
        <Select value={venueId} onValueChange={(v) => setVenueId(v ?? NEW)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NEW}>
              + New venue{request.venue_name ? `: ${request.venue_name}` : ""}
            </SelectItem>
            {venues.map((v) => (
              <SelectItem key={v.id} value={v.id}>
                {v.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {venueId === NEW && (
          <Input name="new_venue_name" placeholder="Venue name" defaultValue={request.venue_name ?? ""} />
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="start_datetime">Date &amp; time</Label>
          <Input
            id="start_datetime"
            name="start_datetime"
            type="datetime-local"
            defaultValue={defaultDatetime}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ticket_url">Ticket URL</Label>
          <Input id="ticket_url" name="ticket_url" type="url" defaultValue={request.event_url ?? ""} />
        </div>
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Creating…" : "Approve & create event"}
      </Button>
    </form>
  );
}
