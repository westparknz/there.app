import type { Metadata } from "next";
import Link from "next/link";
import { getRequests } from "@/lib/queries/admin";
import { Badge } from "@/components/ui/badge";
import { formatShortDate } from "@/lib/format";
import type { EventRequestStatus } from "@/types/database";

export const metadata: Metadata = { title: "Admin · Requests" };

const STATUS_VARIANT: Record<EventRequestStatus, "outline" | "default" | "secondary" | "destructive"> = {
  pending: "outline",
  approved: "default",
  rejected: "destructive",
  duplicate: "secondary",
};

export default async function AdminRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: EventRequestStatus }>;
}) {
  const { status } = await searchParams;
  const requests = await getRequests(status);

  const filters: (EventRequestStatus | undefined)[] = [
    undefined,
    "pending",
    "approved",
    "rejected",
    "duplicate",
  ];

  return (
    <div className="space-y-4">
      <h1 className="font-heading text-2xl tracking-wide">Event requests</h1>

      <div className="flex flex-wrap gap-2 text-sm">
        {filters.map((f) => (
          <Link
            key={f ?? "all"}
            href={f ? `/admin/requests?status=${f}` : "/admin/requests"}
            className={`rounded-full border px-3 py-1 ${
              status === f ? "border-brand text-brand" : "border-border text-muted-foreground"
            }`}
          >
            {f ?? "All"}
          </Link>
        ))}
      </div>

      {requests.length === 0 ? (
        <p className="text-sm text-muted-foreground">No requests here.</p>
      ) : (
        <ul className="divide-y divide-border">
          {requests.map((r) => (
            <li key={r.id}>
              <Link
                href={`/admin/requests/${r.id}`}
                className="flex items-center justify-between gap-3 py-3 hover:bg-secondary/40"
              >
                <div className="min-w-0">
                  <p className="line-clamp-1 font-medium">{r.event_title}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.performer_name ? `${r.performer_name} · ` : ""}
                    {r.venue_name ?? "No venue given"} · {formatShortDate(r.created_at)}
                  </p>
                </div>
                <Badge variant={STATUS_VARIANT[r.status]}>{r.status}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
