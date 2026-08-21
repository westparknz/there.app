import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFollowers, getProfileByUsername } from "@/lib/queries/profiles";
import { UserList } from "@/components/profile/user-list";

export const metadata: Metadata = { title: "Followers" };

export default async function FollowersPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  if (!profile) notFound();

  const followers = await getFollowers(profile.id);

  return (
    <div className="pt-6 pb-16">
      <h1 className="font-heading px-4 text-2xl tracking-wide md:px-0">
        {profile.display_name}&apos;s followers
      </h1>
      <div className="mt-4 px-4 md:px-0">
        <UserList users={followers} emptyMessage="No followers yet." />
      </div>
    </div>
  );
}
