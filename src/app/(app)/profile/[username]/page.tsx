import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProfileByUsername, getProfileStats } from "@/lib/queries/profiles";
import { getUserDiary, getUserReviews, getUserSavedEvents } from "@/lib/queries/diary";
import { getUserVenuePassport } from "@/lib/queries/passport";
import { createClient } from "@/lib/supabase/server";
import { ProfileHeader } from "@/components/profile/profile-header";
import { DiaryList } from "@/components/profile/diary-list";
import { SavedList } from "@/components/profile/saved-list";
import { PassportGrid } from "@/components/venue/passport-grid";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  if (!profile) return { title: "Profile not found" };
  return { title: profile.display_name };
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  if (!profile) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isOwner = user?.id === profile.id;

  let viewerFollows = false;
  if (user && !isOwner) {
    const { data } = await supabase
      .from("follows")
      .select("follower_id")
      .eq("follower_id", user.id)
      .eq("following_id", profile.id)
      .maybeSingle();
    viewerFollows = !!data;
  }

  const [stats, diary, reviews, saved, passport] = await Promise.all([
    getProfileStats(profile.id),
    getUserDiary(profile.id),
    getUserReviews(profile.id),
    getUserSavedEvents(profile.id),
    getUserVenuePassport(profile.id),
  ]);

  const attendedOccurrenceIds = new Set(diary.map((d) => d.event_occurrences.id));

  return (
    <div className="pb-16">
      <ProfileHeader
        profile={profile}
        stats={stats}
        isOwner={isOwner}
        viewerId={user?.id ?? null}
        viewerFollows={viewerFollows}
      />

      <div className="mt-8 px-4 md:px-0">
        <Tabs defaultValue="diary">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="diary">Diary</TabsTrigger>
            <TabsTrigger value="reviews">Reviews</TabsTrigger>
            <TabsTrigger value="saved">Saved</TabsTrigger>
            <TabsTrigger value="venues">Venues</TabsTrigger>
          </TabsList>

          <TabsContent value="diary" className="pt-4">
            <DiaryList
              entries={diary}
              isOwner={isOwner}
              emptyTitle="No shows logged yet"
              emptyDescription={
                isOwner ? "Mark yourself as THERE at a past event to start your diary." : undefined
              }
            />
          </TabsContent>
          <TabsContent value="reviews" className="pt-4">
            <DiaryList
              entries={reviews}
              isOwner={isOwner}
              emptyTitle="No reviews yet"
              emptyDescription={isOwner ? "Add a review next time you log a show." : undefined}
            />
          </TabsContent>
          <TabsContent value="saved" className="pt-4">
            <SavedList entries={saved} attendedOccurrenceIds={attendedOccurrenceIds} />
          </TabsContent>
          <TabsContent value="venues" className="pt-4">
            <PassportGrid entries={passport} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
