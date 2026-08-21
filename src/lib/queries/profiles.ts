import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];

/** The signed-in user's profile, or null if logged out or mid-onboarding. */
export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return data;
}

export async function getProfileByUsername(username: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username)
    .maybeSingle();
  return data;
}

export async function getFollowers(profileId: string): Promise<Profile[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("follows")
    .select("profiles!follower_id ( * )")
    .eq("following_id", profileId);
  return ((data ?? []) as unknown as { profiles: Profile }[]).map((r) => r.profiles);
}

export async function getFollowing(profileId: string): Promise<Profile[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("follows")
    .select("profiles!following_id ( * )")
    .eq("follower_id", profileId);
  return ((data ?? []) as unknown as { profiles: Profile }[]).map((r) => r.profiles);
}

export interface ProfileStats {
  eventsAttended: number;
  venuesVisited: number;
  followerCount: number;
  followingCount: number;
  categoryCounts: { comedy: number; music: number; theatre: number };
}

export async function getProfileStats(profileId: string): Promise<ProfileStats> {
  const supabase = await createClient();

  const [{ count: eventsAttended }, { count: followerCount }, { count: followingCount }, { data: visits }] =
    await Promise.all([
      supabase
        .from("attendance")
        .select("id", { count: "exact", head: true })
        .eq("user_id", profileId)
        .eq("attended", true),
      supabase
        .from("follows")
        .select("follower_id", { count: "exact", head: true })
        .eq("following_id", profileId),
      supabase
        .from("follows")
        .select("following_id", { count: "exact", head: true })
        .eq("follower_id", profileId),
      supabase.from("user_venue_visits").select("venue_id").eq("user_id", profileId),
    ]);

  const { data: categoryRows } = await supabase
    .from("attendance")
    .select("event_occurrences ( event_series ( category ) )")
    .eq("user_id", profileId)
    .eq("attended", true);

  const categoryCounts = { comedy: 0, music: 0, theatre: 0 };
  for (const row of (categoryRows ?? []) as unknown as {
    event_occurrences: { event_series: { category: keyof typeof categoryCounts } } | null;
  }[]) {
    const category = row.event_occurrences?.event_series?.category;
    if (category) categoryCounts[category]++;
  }

  return {
    eventsAttended: eventsAttended ?? 0,
    venuesVisited: visits?.length ?? 0,
    followerCount: followerCount ?? 0,
    followingCount: followingCount ?? 0,
    categoryCounts,
  };
}
