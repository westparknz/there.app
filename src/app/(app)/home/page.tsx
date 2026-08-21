import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { getActivityForUsers, getFollowingIds } from "@/lib/queries/feed";
import { getUpcomingEvents } from "@/lib/queries/events";
import { ActivityFeedItem } from "@/components/activity/activity-feed-item";
import { EventRail } from "@/components/event/event-rail";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const followingIds = await getFollowingIds(profile.id);
  const [activity, popular] = await Promise.all([
    getActivityForUsers([profile.id, ...followingIds], 12),
    getUpcomingEvents({ limit: 10 }),
  ]);

  return (
    <div className="pt-6 pb-16">
      <h1 className="font-heading px-4 text-2xl tracking-wide md:px-0">Home</h1>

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
            title="Your feed is quiet"
            description="Follow people you know, or log your first show, to start seeing activity here."
            action={
              <Button nativeButton={false} render={<Link href="/discover" />}>
                Explore events
              </Button>
            }
          />
        )}
      </div>

      <div className="mt-2">
        <EventRail title="Popular in Auckland" events={popular} />
      </div>
    </div>
  );
}
