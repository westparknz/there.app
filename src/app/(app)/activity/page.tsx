import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { getActivityForUsers, getFollowingIds } from "@/lib/queries/feed";
import { ActivityFeedItem } from "@/components/activity/activity-feed-item";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata: Metadata = { title: "Activity" };

export default async function ActivityPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const followingIds = await getFollowingIds(profile.id);
  const activity = await getActivityForUsers([profile.id, ...followingIds], 50);

  return (
    <div className="pt-6 pb-16">
      <h1 className="font-heading px-4 text-2xl tracking-wide md:px-0">Activity</h1>
      <div className="mt-4 px-4 md:px-0">
        {activity.length > 0 ? (
          <ul className="divide-y divide-border">
            {activity.map((item) => (
              <ActivityFeedItem key={`${item.type}-${item.id}`} item={item} />
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={Sparkles}
            title="Nothing yet"
            description="Activity from you and the people you follow will show up here."
          />
        )}
      </div>
    </div>
  );
}
