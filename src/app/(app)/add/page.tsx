import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { createClient } from "@/lib/supabase/server";
import { RequestForm } from "@/components/requests/request-form";
import { Badge } from "@/components/ui/badge";
import { formatShortDate } from "@/lib/format";

export const metadata: Metadata = { title: "Add an event" };

const STATUS_VARIANT: Record<string, "outline" | "default" | "secondary" | "destructive"> = {
  pending: "outline",
  approved: "default",
  rejected: "destructive",
  duplicate: "secondary",
};

export default async function AddPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const { data: myRequests } = await supabase
    .from("event_requests")
    .select("id, event_title, status, created_at")
    .eq("submitted_by", profile.id)
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-lg pt-6 pb-16">
      <div className="px-4 md:px-0">
        <h1 className="font-heading text-2xl tracking-wide">Request an event</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Can&apos;t find a show on THERE? Tell us about it and we&apos;ll add it.
        </p>
      </div>

      <div className="mt-6 px-4 md:px-0">
        <RequestForm />
      </div>

      {myRequests && myRequests.length > 0 && (
        <div className="mt-8 px-4 md:px-0">
          <h2 className="font-heading mb-2 text-lg tracking-wide">Your requests</h2>
          <ul className="divide-y divide-border">
            {myRequests.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="line-clamp-1 font-medium">{r.event_title}</p>
                  <p className="text-xs text-muted-foreground">{formatShortDate(r.created_at)}</p>
                </div>
                <Badge variant={STATUS_VARIANT[r.status]}>{r.status}</Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
