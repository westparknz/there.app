import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getRequestById } from "@/lib/queries/admin";
import { listPerformers } from "@/lib/queries/performers";
import { listVenues } from "@/lib/queries/venues";
import { ApproveRequestForm } from "@/components/requests/approve-request-form";
import { RejectDuplicateButtons } from "@/components/requests/reject-duplicate-buttons";
import { Badge } from "@/components/ui/badge";
import { formatShortDate } from "@/lib/format";

export const metadata: Metadata = { title: "Admin · Review request" };

export default async function AdminRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const request = await getRequestById(id);
  if (!request) notFound();

  const [performers, venues] = await Promise.all([listPerformers(), listVenues()]);

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <Link href="/admin/requests" className="text-sm text-muted-foreground hover:text-foreground">
          ← All requests
        </Link>
        <div className="mt-2 flex items-center gap-2">
          <h1 className="font-heading text-2xl tracking-wide">{request.event_title}</h1>
          <Badge variant={request.status === "pending" ? "outline" : "secondary"}>
            {request.status}
          </Badge>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Requested {formatShortDate(request.created_at)}
          {request.performer_name ? ` · ${request.performer_name}` : ""}
          {request.venue_name ? ` · ${request.venue_name}` : ""} · {request.category}
        </p>
        {request.notes && <p className="mt-2 text-sm text-foreground/90">{request.notes}</p>}
        {request.event_url && (
          <a
            href={request.event_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-block text-sm text-brand hover:underline"
          >
            {request.event_url}
          </a>
        )}
      </div>

      {request.status === "pending" ? (
        <>
          <ApproveRequestForm request={request} performers={performers} venues={venues} />
          <div className="border-t border-border pt-4">
            <RejectDuplicateButtons requestId={request.id} />
          </div>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          This request has already been reviewed
          {request.reviewed_at ? ` on ${formatShortDate(request.reviewed_at)}` : ""}.
        </p>
      )}
    </div>
  );
}
