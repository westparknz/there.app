import type { Metadata } from "next";
import Link from "next/link";
import { listAllEvents } from "@/lib/queries/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatEventDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Admin · Events" };

export default async function AdminEventsPage() {
  const events = await listAllEvents();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl tracking-wide">Events</h1>
        <Button nativeButton={false} render={<Link href="/admin/events/new" />}>
          Create event
        </Button>
      </div>
      <ul className="divide-y divide-border">
        {events.map((e) => (
          <li key={e.id}>
            <Link
              href={`/admin/events/${e.id}/edit`}
              className="flex items-center justify-between gap-3 py-3 hover:bg-secondary/40"
            >
              <div className="min-w-0">
                <p className="line-clamp-1 font-medium">{e.event_series.title}</p>
                <p className="text-xs text-muted-foreground">
                  {e.venues.name} · {formatEventDateTime(e.start_datetime)}
                </p>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <Badge variant="outline">{e.status}</Badge>
                {e.source_type === "community_submitted" && (
                  <Badge className="bg-brand text-brand-foreground">Community</Badge>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
