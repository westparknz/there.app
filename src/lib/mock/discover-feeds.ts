import type { MockLivingEvent, MockMoment } from "@/lib/mock/living-events";
import { MOCK_LIVING_EVENTS } from "@/lib/mock/living-events";

const MOMENT_WEIGHT: Record<MockMoment["type"], number> = { photo: 12, video: 18, review: 9, memory: 9 };

/**
 * Community: engagement, not chronology or ticket status. Real attendance,
 * real content, real reactions — trending and Community Submitted both get
 * a boost since both are signals of THERE's own community driving an
 * event's visibility, not the event's own marketing.
 */
export function engagementScore(event: MockLivingEvent): number {
  const contentScore = event.moments.reduce((sum, m) => sum + MOMENT_WEIGHT[m.type], 0);
  return event.attendedCount * 0.4 + contentScore * 8 + (event.trending ? 400 : 0) + (event.communitySubmitted ? 120 : 0);
}

export function getCommunityFeed(events: MockLivingEvent[] = MOCK_LIVING_EVENTS): MockLivingEvent[] {
  return [...events].sort((a, b) => engagementScore(b) - engagementScore(a));
}

function uniqueFriendContributors(event: MockLivingEvent) {
  const seen = new Set<string>();
  return event.moments
    .map((m) => m.contributor)
    .filter((c) => c.relationship != null)
    .filter((c) => {
      if (seen.has(c.username)) return false;
      seen.add(c.username);
      return true;
    });
}

/** Friends: only events someone the viewer knows actually shows up in. */
export function getFriendsFeed(events: MockLivingEvent[] = MOCK_LIVING_EVENTS): MockLivingEvent[] {
  return events
    .filter((e) => uniqueFriendContributors(e).length > 0)
    .sort((a, b) => {
      const af = uniqueFriendContributors(a).length;
      const bf = uniqueFriendContributors(b).length;
      if (af !== bf) return bf - af;
      return engagementScore(b) - engagementScore(a);
    });
}

/** Near You: distance first, full stop — not a popularity ranking wearing a geo filter. */
export function getNearYouFeed(maxKm: number, events: MockLivingEvent[] = MOCK_LIVING_EVENTS): MockLivingEvent[] {
  return events.filter((e) => e.distanceKm <= maxKm).sort((a, b) => a.distanceKm - b.distanceKm);
}

/**
 * "Why is this here" — the explicit social-context line the Friends tab
 * needs so the reason an event surfaced is never left implicit.
 */
export function friendReason(event: MockLivingEvent): string | null {
  const friends = uniqueFriendContributors(event);
  if (friends.length === 0) return null;
  const firstNames = friends.map((f) => f.name.split(" ")[0]);

  if (friends.length >= 2) {
    const rest = friends.length - 2;
    return `${firstNames[0]}, ${firstNames[1]}${rest > 0 ? ` + ${rest} other${rest > 1 ? "s" : ""}` : ""} were THERE`;
  }

  const friendMoments = event.moments.filter((m) => m.contributor.username === friends[0].username);
  const kinds = new Set(friendMoments.map((m) => m.type));
  if (kinds.has("photo") || kinds.has("video")) return `${firstNames[0]} added photos`;
  if (kinds.has("review")) return `${firstNames[0]} reviewed this`;
  if (kinds.has("memory")) return `${firstNames[0]} added a memory`;
  return `${firstNames[0]} was THERE`;
}
