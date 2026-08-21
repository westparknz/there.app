import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { getUserVenuePassport } from "@/lib/queries/passport";
import { PassportGrid } from "@/components/venue/passport-grid";
import { formatCount } from "@/lib/format";

export const metadata: Metadata = { title: "Venue Passport" };

export default async function PassportPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const entries = await getUserVenuePassport(profile.id);

  return (
    <div className="pt-6 pb-16">
      <div className="px-4 md:px-0">
        <h1 className="font-heading text-2xl tracking-wide">Venue Passport</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {entries.length > 0
            ? `${formatCount(entries.length, "venue")} collected.`
            : "Your collection starts with your first show."}
        </p>
      </div>
      <div className="mt-6 px-4 md:px-0">
        <PassportGrid entries={entries} />
      </div>
    </div>
  );
}
