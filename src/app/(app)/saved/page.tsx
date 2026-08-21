import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { getUserDiary, getUserSavedEvents } from "@/lib/queries/diary";
import { SavedList } from "@/components/profile/saved-list";

export const metadata: Metadata = { title: "Saved" };

export default async function SavedPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const [saved, diary] = await Promise.all([
    getUserSavedEvents(profile.id),
    getUserDiary(profile.id),
  ]);
  const attendedOccurrenceIds = new Set(diary.map((d) => d.event_occurrences.id));

  return (
    <div className="pt-6 pb-16">
      <h1 className="font-heading px-4 text-2xl tracking-wide md:px-0">Saved</h1>
      <div className="mt-4 px-4 md:px-0">
        <SavedList entries={saved} attendedOccurrenceIds={attendedOccurrenceIds} />
      </div>
    </div>
  );
}
