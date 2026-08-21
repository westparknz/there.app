import type { Metadata } from "next";
import Link from "next/link";
import { listVenues } from "@/lib/queries/venues";
import { VenueForm } from "@/components/admin/venue-form";

export const metadata: Metadata = { title: "Admin · Venues" };

export default async function AdminVenuesPage() {
  const venues = await listVenues();

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <h1 className="font-heading text-2xl tracking-wide">Venues</h1>
        <ul className="mt-4 divide-y divide-border">
          {venues.map((v) => (
            <li key={v.id}>
              <Link
                href={`/admin/venues/${v.id}/edit`}
                className="flex items-center justify-between py-2.5 text-sm hover:text-brand"
              >
                <span>{v.name}</span>
                <span className="text-xs text-muted-foreground">{v.city}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="font-heading mb-4 text-lg tracking-wide">Create venue</h2>
        <VenueForm />
      </div>
    </div>
  );
}
