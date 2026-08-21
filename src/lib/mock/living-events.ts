import type { EventCategory } from "@/types/database";

/**
 * Prototype-only mock data for the living-event tile concept (homepage
 * masonry + Discover's Community/Friends/Near You tabs). Real attendee
 * photo/video content doesn't exist yet in the database in any volume (the
 * `event-media` bucket was only just set up), so this stands in to let the
 * concept be evaluated at full richness — multiple moments, multiple
 * contributors, real relationship and engagement variety — rather than
 * against today's near-empty real data. Every image is real, licensed
 * Unsplash photography (the same verified pool already used by
 * scripts/seed.ts); the one video clip is MDN's public-domain sample.
 * Nothing here writes to or reads from Supabase.
 */

function unsplash(id: string, w = 900, h = 1200) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${h}&q=80`;
}

const SAMPLE_VIDEO = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

/**
 * A deterministic stand-in for "how much reaction/engagement this specific
 * piece of content got" (views, likes — whatever THERE eventually tracks
 * per moment, not per event). Pure function of the id, so it's identical on
 * server and client — plain Math.random() here would desync SSR from
 * hydration since this module is evaluated once in each environment.
 */
function seededEngagement(id: string, base = 40, spread = 140) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return base + (hash % spread);
}

export interface MockContributor {
  name: string;
  username: string;
  avatarUrl: string;
  relationship: "friend" | "following" | "mutual" | null;
}

export interface MockMoment {
  id: string;
  type: "photo" | "video" | "review" | "memory";
  url?: string;
  text?: string;
  rating?: number;
  contributor: MockContributor;
  createdAt: string;
  /** Reactions/views on this specific piece of content — decides the tile's static cover, independent of relationship rank. */
  engagement: number;
}

export interface MockLivingEvent {
  id: string;
  title: string;
  performer: string;
  venue: string;
  city: string;
  category: EventCategory;
  attendedCount: number;
  aspect: string;
  moments: MockMoment[];
  /** Gaining engagement quickly right now — Community tab signal. */
  trending: boolean;
  /** Came in through the community request pipeline — provenance, shown as a small stamp. */
  communitySubmitted: boolean;
  /** The community validated this one — shown as a green star beside the title, distinct from Community Submitted. */
  communityPick: boolean;
  /** Straight-line distance from the viewer — Near You signal. */
  distanceKm: number;
  /** Letterboxd-style aggregate — only from people who marked I was THERE. */
  avgRating: number;
  ratingCount: number;
}

const PEOPLE: Record<string, MockContributor> = {
  angel: {
    name: "Angel",
    username: "angel",
    avatarUrl: unsplash("1580489944761-15a19d654956", 200, 200),
    relationship: "friend",
  },
  maya: {
    name: "Maya Chen",
    username: "maya_chen",
    avatarUrl: unsplash("1580489944761-15a19d654956", 200, 200),
    relationship: "friend",
  },
  liam: {
    name: "Liam Ross",
    username: "liam_ross",
    avatarUrl: unsplash("1507003211169-0a1dd7228f2d", 200, 200),
    relationship: "following",
  },
  zoe: {
    name: "Zoe Tapia",
    username: "zoe_tapia",
    avatarUrl: unsplash("1506863530036-1efeddceb993", 200, 200),
    relationship: "mutual",
  },
  sam: {
    name: "Sam Okafor",
    username: "sam_okafor",
    avatarUrl: unsplash("1633332755192-727a05c4013d", 200, 200),
    relationship: "friend",
  },
  tiana: {
    name: "Tiana Wells",
    username: "tiana_wells",
    avatarUrl: unsplash("1614283233556-f35b0c801ef1", 200, 200),
    relationship: "friend",
  },
  kahu: {
    name: "Kahu Ngata",
    username: "kahu_ngata",
    avatarUrl: unsplash("1600180758890-6b94519a8ba6", 200, 200),
    relationship: null,
  },
  priya: {
    name: "Priya Nair",
    username: "priya_nair",
    avatarUrl: unsplash("1614283233556-f35b0c801ef1", 200, 200),
    relationship: null,
  },
  ben: {
    name: "Ben Foster",
    username: "ben_foster",
    avatarUrl: unsplash("1633332755192-727a05c4013d", 200, 200),
    relationship: "following",
  },
  jordan: {
    name: "Jordan Blake",
    username: "jordan_blake",
    avatarUrl: unsplash("1507003211169-0a1dd7228f2d", 200, 200),
    relationship: null,
  },
  ruby: {
    name: "Ruby Sinclair",
    username: "ruby_sinclair",
    avatarUrl: unsplash("1506863530036-1efeddceb993", 200, 200),
    relationship: null,
  },
};

function moments(
  eventKey: string,
  entries: {
    type: "photo" | "video" | "review" | "memory";
    photoId?: string;
    text?: string;
    rating?: number;
    person: keyof typeof PEOPLE;
    hoursAgo: number;
    /** Explicit override — otherwise a deterministic default so cover selection stays stable. */
    engagement?: number;
  }[],
): MockMoment[] {
  return entries.map((e, i) => {
    const id = `${eventKey}-${i}`;
    return {
      id,
      type: e.type,
      url: e.type === "video" ? SAMPLE_VIDEO : e.type === "photo" ? unsplash(e.photoId!, 900, 1200) : undefined,
      text: e.text,
      rating: e.rating,
      contributor: PEOPLE[e.person],
      createdAt: new Date(Date.now() - e.hoursAgo * 3600_000).toISOString(),
      engagement: e.engagement ?? seededEngagement(id),
    };
  });
}

// Relationship-first order is the ranking contract: each list is already
// sorted friend > following > mutual > null, matching getRelationshipMap.
export const MOCK_LIVING_EVENTS: MockLivingEvent[] = [
  {
    id: "mock-1",
    title: "Lion & Compass Live",
    performer: "Lion & Compass",
    venue: "Ponsonby Underground",
    city: "Auckland",
    category: "comedy",
    attendedCount: 284,
    aspect: "aspect-[3/4]",
    trending: true,
    communitySubmitted: true,
    communityPick: true,
    distanceKm: 1.2,
    avgRating: 4.6,
    ratingCount: 96,
    moments: moments("m1", [
      { type: "video", person: "angel", hoursAgo: 3, engagement: 480 },
      { type: "photo", photoId: "1585699324551-f6c309eedeca", person: "liam", hoursAgo: 4 },
      { type: "memory", person: "sam", hoursAgo: 4, text: "Front row, and Angel nearly got pulled up on stage. Never laughed that hard." },
      { type: "photo", photoId: "1587909209111-5097ee578ec3", person: "kahu", hoursAgo: 5 },
      { type: "review", person: "priya", hoursAgo: 5, rating: 4.5, text: "Sharpest sketch writing I've seen from a local duo in years." },
    ]),
  },
  {
    id: "mock-2",
    title: "Harbour Static: Low Tide Tour",
    performer: "Harbour Static",
    venue: "Wynyard Live",
    city: "Auckland",
    category: "music",
    attendedCount: 1842,
    aspect: "aspect-[4/5]",
    trending: true,
    communitySubmitted: false,
    communityPick: true,
    distanceKm: 3.4,
    avgRating: 4.7,
    ratingCount: 512,
    moments: moments("m2", [
      { type: "photo", photoId: "1470229722913-7c0e2dbbafd3", person: "maya", hoursAgo: 14 },
      { type: "video", person: "zoe", hoursAgo: 15 },
      { type: "photo", photoId: "1459749411175-04bf5292ceea", person: "ben", hoursAgo: 15 },
      { type: "review", person: "tiana", hoursAgo: 16, rating: 5, text: "The whole waterfront was singing the bridge back at them. Unreal." },
      { type: "photo", photoId: "1493676304819-0d7a8d026dcf", person: "kahu", hoursAgo: 16 },
      { type: "photo", photoId: "1524368535928-5b5e00ddc76b", person: "priya", hoursAgo: 16 },
    ]),
  },
  {
    id: "mock-3",
    title: "Glasshouse",
    performer: "Small City Theatre Co",
    venue: "Karangahape Theatre",
    city: "Auckland",
    category: "theatre",
    attendedCount: 96,
    aspect: "aspect-square",
    trending: false,
    communitySubmitted: false,
    communityPick: false,
    distanceKm: 0.6,
    avgRating: 4.8,
    ratingCount: 41,
    moments: moments("m3", [
      { type: "photo", photoId: "1503095396549-807759245b35", person: "liam", hoursAgo: 20 },
      { type: "memory", person: "maya", hoursAgo: 21, text: "Cried at a play about a kitchen table. Did not expect that on a Tuesday." },
    ]),
  },
  {
    id: "mock-4",
    title: "Nadia Cross: Small Talk",
    performer: "Nadia Cross",
    venue: "Queen Street Comedy Club",
    city: "Auckland",
    category: "comedy",
    attendedCount: 612,
    aspect: "aspect-[4/5]",
    trending: false,
    communitySubmitted: false,
    communityPick: false,
    distanceKm: 2.1,
    avgRating: 4.3,
    ratingCount: 158,
    moments: moments("m4", [
      { type: "photo", photoId: "1541532713592-79a0317b6b77", person: "angel", hoursAgo: 40 },
      { type: "photo", photoId: "1585699324551-f6c309eedeca", person: "ben", hoursAgo: 41 },
      { type: "video", person: "priya", hoursAgo: 41, engagement: 420 },
      { type: "photo", photoId: "1587909209111-5097ee578ec3", person: "kahu", hoursAgo: 42 },
    ]),
  },
  {
    id: "mock-5",
    title: "Neon Marlin: Electric Bloom",
    performer: "Neon Marlin",
    venue: "Wynyard Live",
    city: "Auckland",
    category: "music",
    attendedCount: 2310,
    aspect: "aspect-[3/4]",
    trending: true,
    communitySubmitted: false,
    communityPick: true,
    distanceKm: 3.4,
    avgRating: 4.8,
    ratingCount: 640,
    moments: moments("m5", [
      { type: "video", person: "maya", hoursAgo: 60, engagement: 510 },
      { type: "photo", photoId: "1470229722913-7c0e2dbbafd3", person: "liam", hoursAgo: 61 },
      { type: "photo", photoId: "1459749411175-04bf5292ceea", person: "zoe", hoursAgo: 61 },
      { type: "review", person: "sam", hoursAgo: 62, rating: 4.5, text: "Two-hour set, zero filler. Best production I've seen at Wynyard." },
      { type: "photo", photoId: "1493676304819-0d7a8d026dcf", person: "kahu", hoursAgo: 62 },
      { type: "photo", photoId: "1524368535928-5b5e00ddc76b", person: "ben", hoursAgo: 63 },
      { type: "photo", photoId: "1470229722913-7c0e2dbbafd3", person: "priya", hoursAgo: 64 },
    ]),
  },
  {
    id: "mock-6",
    title: "The Wayfinder",
    performer: "Bright Empire Productions",
    venue: "Tāmaki Hall",
    city: "Auckland",
    category: "theatre",
    attendedCount: 158,
    aspect: "aspect-[4/3]",
    trending: false,
    communitySubmitted: true,
    communityPick: false,
    distanceKm: 6.8,
    avgRating: 4.2,
    ratingCount: 52,
    moments: moments("m6", [
      { type: "photo", photoId: "1516450360452-9312f5e86fc7", person: "angel", hoursAgo: 90 },
      { type: "photo", photoId: "1516450360452-9312f5e86fc7", person: "kahu", hoursAgo: 91 },
      { type: "photo", photoId: "1516450360452-9312f5e86fc7", person: "priya", hoursAgo: 92 },
    ]),
  },
  {
    id: "mock-7",
    title: "Ana Rialto Acoustic",
    performer: "Ana Rialto",
    venue: "Harbour Room",
    city: "Auckland",
    category: "music",
    attendedCount: 340,
    aspect: "aspect-square",
    trending: false,
    communitySubmitted: false,
    communityPick: false,
    distanceKm: 1.9,
    avgRating: 4.5,
    ratingCount: 97,
    moments: moments("m7", [
      { type: "photo", photoId: "1459749411175-04bf5292ceea", person: "liam", hoursAgo: 30 },
      { type: "photo", photoId: "1524368535928-5b5e00ddc76b", person: "maya", hoursAgo: 31 },
      { type: "video", person: "zoe", hoursAgo: 31 },
    ]),
  },
  {
    id: "mock-8",
    title: "Friday Night Improv",
    performer: "Late Show Collective",
    venue: "Queen Street Comedy Club",
    city: "Auckland",
    category: "comedy",
    attendedCount: 74,
    aspect: "aspect-[4/5]",
    trending: false,
    communitySubmitted: false,
    communityPick: false,
    distanceKm: 2.1,
    avgRating: 4.0,
    ratingCount: 22,
    moments: moments("m8", [
      { type: "photo", photoId: "1527224857830-43a7acc85260", person: "kahu", hoursAgo: 200 },
      { type: "photo", photoId: "1541532713592-79a0317b6b77", person: "ben", hoursAgo: 201 },
    ]),
  },
  {
    id: "mock-9",
    title: "Salt",
    performer: "Tui & Bone",
    venue: "West Park Studio",
    city: "Auckland",
    category: "theatre",
    attendedCount: 122,
    aspect: "aspect-[3/4]",
    trending: false,
    communitySubmitted: false,
    communityPick: false,
    distanceKm: 9.3,
    avgRating: 4.1,
    ratingCount: 34,
    moments: moments("m9", [
      { type: "photo", photoId: "1516450360452-9312f5e86fc7", person: "angel", hoursAgo: 260 },
      { type: "photo", photoId: "1503095396549-807759245b35", person: "maya", hoursAgo: 261 },
      { type: "photo", photoId: "1587909209111-5097ee578ec3", person: "priya", hoursAgo: 262 },
    ]),
  },
  {
    id: "mock-10",
    title: "Midnight Ferry: Night Sailing",
    performer: "Midnight Ferry",
    venue: "The Civic Annex",
    city: "Auckland",
    category: "music",
    attendedCount: 890,
    aspect: "aspect-[4/5]",
    trending: true,
    communitySubmitted: false,
    communityPick: true,
    distanceKm: 4.5,
    avgRating: 4.6,
    ratingCount: 231,
    moments: moments("m10", [
      { type: "photo", photoId: "1470229722913-7c0e2dbbafd3", person: "tiana", hoursAgo: 8 },
      { type: "photo", photoId: "1459749411175-04bf5292ceea", person: "sam", hoursAgo: 9 },
      { type: "video", person: "zoe", hoursAgo: 9 },
      { type: "memory", person: "maya", hoursAgo: 10, text: "45 minutes, no encore, walked out ringing. Exactly the point." },
      { type: "photo", photoId: "1524368535928-5b5e00ddc76b", person: "jordan", hoursAgo: 10 },
    ]),
  },
  {
    id: "mock-11",
    title: "Kev Tualau: Late Checkout",
    performer: "Kev Tualau",
    venue: "Karangahape Theatre",
    city: "Auckland",
    category: "comedy",
    attendedCount: 410,
    aspect: "aspect-square",
    trending: false,
    communitySubmitted: false,
    communityPick: false,
    distanceKm: 0.6,
    avgRating: 4.4,
    ratingCount: 133,
    moments: moments("m11", [
      { type: "photo", photoId: "1541532713592-79a0317b6b77", person: "liam", hoursAgo: 26 },
      { type: "review", person: "ben", hoursAgo: 27, rating: 4, text: "Crowd work is unmatched, front row survived intact." },
      { type: "photo", photoId: "1585699324551-f6c309eedeca", person: "ruby", hoursAgo: 27 },
    ]),
  },
  {
    id: "mock-12",
    title: "The Attic Collective: Static",
    performer: "The Attic Collective",
    venue: "The Civic Annex",
    city: "Auckland",
    category: "theatre",
    attendedCount: 205,
    aspect: "aspect-[4/3]",
    trending: false,
    communitySubmitted: true,
    communityPick: false,
    distanceKm: 4.5,
    avgRating: 4.3,
    ratingCount: 61,
    moments: moments("m12", [
      { type: "photo", photoId: "1503095396549-807759245b35", person: "jordan", hoursAgo: 120 },
      { type: "photo", photoId: "1516450360452-9312f5e86fc7", person: "kahu", hoursAgo: 121 },
      { type: "memory", person: "ruby", hoursAgo: 122, text: "Devised the whole thing in a car park. You could tell, in the best way." },
    ]),
  },
];
