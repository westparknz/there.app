import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { VenueForm } from "@/components/admin/venue-form";
import type { Venue } from "@/lib/queries/venues";

export const metadata: Metadata = { title: "Admin · Edit venue" };

export default async function EditVenuePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: venue } = await supabase.from("venues").select("*").eq("id", id).maybeSingle<Venue>();
  if (!venue) notFound();

  return (
    <div className="max-w-lg">
      <h1 className="font-heading text-2xl tracking-wide">Edit {venue.name}</h1>
      <div className="mt-4">
        <VenueForm venue={venue} />
      </div>
    </div>
  );
}
