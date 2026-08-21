import Link from "next/link";
import { Wordmark } from "@/components/shared/wordmark";
import { Button } from "@/components/ui/button";
import { JustLoggedRail } from "@/components/home/just-logged-rail";
import { HomeFeedTabs } from "@/components/home/home-feed-tabs";
import { EventRail } from "@/components/event/event-rail";
import { getEventsThisWeek, getUpcomingEvents } from "@/lib/queries/events";
import { getJustLoggedActivity } from "@/lib/queries/homepage";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { listVenues } from "@/lib/queries/venues";

export default async function LandingPage() {
  const profile = await getCurrentProfile();
  const [thisWeek, popular, justLogged, venues] = await Promise.all([
    getEventsThisWeek(),
    getUpcomingEvents({ limit: 12 }),
    getJustLoggedActivity(),
    listVenues(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border">
        <div className="flex items-center justify-between px-4 py-4 md:px-[52px]">
          <Link href="/">
            <Wordmark />
          </Link>
          <nav className="flex items-center gap-5">
            <Link
              href="/discover"
              className="hidden text-sm font-medium text-muted-foreground hover:text-foreground sm:inline"
            >
              Discover
            </Link>
            <Link
              href="/lists"
              className="hidden text-sm font-medium text-muted-foreground hover:text-foreground sm:inline"
            >
              Lists
            </Link>
            {profile ? (
              <Button size="sm" nativeButton={false} render={<Link href="/home" />}>
                Following
              </Button>
            ) : (
              <>
                <Link href="/login" className="text-sm font-medium text-muted-foreground hover:text-foreground">
                  Log in
                </Link>
                <Button size="sm" nativeButton={false} render={<Link href="/sign-up" />}>
                  Join THERE
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1 pt-5 pb-4">
        {/* THERE's primary surface: three swipeable feeds, TikTok's
            Following/For You model. Prototype data (see lib/mock/) until
            real attendee content exists in enough volume to rank for real. */}
        <HomeFeedTabs venues={venues} />

        <div className="mt-8 border-t border-border pt-2 md:px-[52px]">
          <EventRail
            title="Happening this week"
            events={thisWeek}
            emptyMessage="Nothing in the next 7 days — check back soon."
          />
          <EventRail title="Popular in Auckland" events={popular} />
        </div>

        <JustLoggedRail items={justLogged} />
      </main>

      <footer className="border-t border-border px-4 py-8 md:px-[52px]">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <Wordmark />
          <p className="text-sm text-muted-foreground">THERE — a record of your live-event history.</p>
        </div>
      </footer>
    </div>
  );
}
