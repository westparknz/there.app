import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFollowing, getProfileByUsername } from "@/lib/queries/profiles";
import { UserList } from "@/components/profile/user-list";

export const metadata: Metadata = { title: "Following" };

export default async function FollowingPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  if (!profile) notFound();

  const following = await getFollowing(profile.id);

  return (
    <div className="pt-6 pb-16">
      <h1 className="font-heading px-4 text-2xl tracking-wide md:px-0">
        {profile.display_name} follows
      </h1>
      <div className="mt-4 px-4 md:px-0">
        <UserList users={following} emptyMessage="Not following anyone yet." />
      </div>
    </div>
  );
}
