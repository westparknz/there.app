import type { Metadata } from "next";
import Link from "next/link";
import { getPendingRequestCount } from "@/lib/queries/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminDashboardPage() {
  const pendingCount = await getPendingRequestCount();

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl tracking-wide">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/admin/requests">
          <Card className="transition-colors hover:border-brand/50">
            <CardHeader>
              <CardTitle>Pending requests</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold">{pendingCount}</p>
              <p className="text-sm text-muted-foreground">Awaiting review</p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/events/new">
          <Card className="transition-colors hover:border-brand/50">
            <CardHeader>
              <CardTitle>Create an event</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Add a performer, venue, and event manually.
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
