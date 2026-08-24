"use client";

import { useEffect, useRef, useState } from "react";
import { SearchX } from "lucide-react";
import { cn } from "@/lib/utils";
import { LivingEventMasonry } from "@/components/home/living-event-masonry";
import { VenueCard } from "@/components/venue/venue-card";
import { EmptyState } from "@/components/shared/empty-state";
import { getCommunityFeed, getFriendsFeed, getNearYouFeed, friendReason } from "@/lib/mock/discover-feeds";
import type { Venue } from "@/lib/queries/venues";

const TABS = [
  { value: "community", label: "Community" },
  { value: "friends", label: "Friends" },
  { value: "near", label: "Near You" },
] as const;

const KM_OPTIONS = [5, 10, 25];

/**
 * THERE's primary surface: three feeds you swipe between, TikTok's
 * Following/For You model — "show me things," not a filter row. This is
 * what `/` leads with; `/discover` is the separate, deliberate
 * search/browse experience for "help me find something."
 *
 * Panels flow with the natural page scroll (no boxed-in, fixed-height
 * scroll trap) — that reads as spacious rather than "cordoned off,"
 * especially on a phone screen. The tradeoff: independent scroll position
 * per feed isn't free from the browser anymore, so it's tracked explicitly
 * below (continuously recorded per active tab, restored on switch) —
 * still works for both tab-click and swipe, just via a few lines of JS
 * instead of the DOM doing it automatically.
 */
export function HomeFeedTabs({ venues }: { venues: Venue[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [km, setKm] = useState(10);
  const scrollPositions = useRef<number[]>([0, 0, 0]);
  const prevIndexRef = useRef(0);

  const communityEvents = getCommunityFeed();
  const friendsEvents = getFriendsFeed();
  const nearEvents = getNearYouFeed(km);

  function goTo(index: number) {
    trackRef.current?.scrollTo({ left: index * trackRef.current.clientWidth, behavior: "smooth" });
  }

  // Detect the active feed from horizontal scroll position, whether it
  // changed via a tab click or a swipe/trackpad gesture.
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    let raf: number;
    function onScroll() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!el) return;
        const index = Math.round(el.scrollLeft / el.clientWidth);
        setActiveIndex((prev) => (prev === index ? prev : index));
      });
    }
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Continuously remember how far down the page is while a given feed is active.
  useEffect(() => {
    function onWindowScroll() {
      scrollPositions.current[activeIndex] = window.scrollY;
    }
    window.addEventListener("scroll", onWindowScroll, { passive: true });
    return () => window.removeEventListener("scroll", onWindowScroll);
  }, [activeIndex]);

  // The moment the active feed actually changes, snap the page back to
  // that feed's own remembered position (0 the first time it's visited).
  useEffect(() => {
    if (prevIndexRef.current === activeIndex) return;
    prevIndexRef.current = activeIndex;
    window.scrollTo({ top: scrollPositions.current[activeIndex], behavior: "instant" });
  }, [activeIndex]);

  return (
    <div>
      {/* Top-level feed navigation, not a filter row — sticky, weighted,
          underlined, exactly the way TikTok's own tab bar reads. */}
      <div
        className="sticky top-0 z-20 flex gap-6 border-b border-border bg-background px-4 md:px-[52px]"
        role="tablist"
        aria-label="Home feed"
      >
        {TABS.map((t, i) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={activeIndex === i}
            onClick={() => goTo(i)}
            className={cn(
              "relative py-3 text-base font-semibold transition-colors",
              activeIndex === i ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
            <span
              className={cn(
                "absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-foreground transition-opacity",
                activeIndex === i ? "opacity-100" : "opacity-0",
              )}
              aria-hidden="true"
            />
          </button>
        ))}
      </div>

      <div className="px-4 pt-4 pb-2 md:px-[52px]">
        <h1 className="text-xl font-semibold text-balance md:text-2xl">
          What live events actually felt like.
        </h1>
      </div>

      <div
        ref={trackRef}
        className="flex items-start snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="w-full shrink-0 snap-start pb-8">
          <LivingEventMasonry events={communityEvents} showTrending />
        </div>

        <div className="w-full shrink-0 snap-start pb-8">
          <LivingEventMasonry events={friendsEvents} getReason={friendReason} />
        </div>

        <div className="w-full shrink-0 snap-start pb-8">
          <div className="mb-3 flex items-center gap-2 px-4 md:px-[52px]">
            <span className="text-xs font-medium text-muted-foreground">Within</span>
            {KM_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setKm(option)}
                aria-pressed={km === option}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  km === option ? "bg-foreground text-background" : "bg-secondary text-foreground hover:bg-secondary/70",
                )}
              >
                {option} km
              </button>
            ))}
          </div>
          {nearEvents.length === 0 ? (
            <div className="px-4 md:px-[52px]">
              <EmptyState icon={SearchX} title="Nothing this close" description="Try widening the distance." />
            </div>
          ) : (
            <LivingEventMasonry events={nearEvents} getDistanceLabel={(e) => `${e.distanceKm.toFixed(1)} km away`} />
          )}
          {venues.length > 0 && (
            <section className="mt-6 pb-4">
              <h2 className="font-heading mb-3 px-4 text-xl tracking-wide md:px-[52px]">Venues nearby</h2>
              <div className="flex gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:px-[52px] [&::-webkit-scrollbar]:hidden">
                {venues.map((v) => (
                  <VenueCard key={v.id} venue={v} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
