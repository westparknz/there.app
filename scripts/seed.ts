/**
 * Resets and repopulates the database with demo data for Auckland comedy,
 * music, and theatre. Safe to re-run — it deletes previously-seeded rows
 * (matched by the fixed emails/slugs below) before inserting fresh ones.
 *
 * Usage: npm run seed   (reads .env.local via dotenv)
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { createClient } from "@supabase/supabase-js";
import type { Database, EventSourceType, EventStatus, VerificationState } from "../src/types/database";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? "there-demo-2026";

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local — copy .env.example first.",
  );
  process.exit(1);
}

const admin = createClient<Database>(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

/**
 * Real, licensed Unsplash photography (free tier only — verified by hand,
 * category-matched to each performer/venue/event), not generic travel
 * placeholders. `id` is the images.unsplash.com photo id.
 */
function unsplash(id: string, w = 800, h = 800) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${h}&q=80`;
}

function daysFromNow(days: number, hour = 20, minute = 0): string {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

// ---------------------------------------------------------------------------
// 1. Source data
// ---------------------------------------------------------------------------

const USERS = [
  {
    key: "maya",
    email: "maya@there.app",
    username: "maya_chen",
    display_name: "Maya Chen",
    bio: "Comedy nights and small venue gigs. Trying to see live music at least twice a month.",
    is_admin: true, // demo account doubles as the admin login
    imageId: "1580489944761-15a19d654956",
  },
  {
    key: "liam",
    email: "liam@there.app",
    username: "liam_ross",
    display_name: "Liam Ross",
    bio: "Theatre kid, unapologetically.",
    is_admin: false,
    imageId: "1757744705465-ea08b0ddc38a",
  },
  {
    key: "zoe",
    email: "zoe@there.app",
    username: "zoe_tapia",
    display_name: "Zoe Tapia",
    bio: "Front row at every gig I can get to.",
    is_admin: false,
    imageId: "1562337404-3044c84ac061",
  },
  {
    key: "kahu",
    email: "kahu@there.app",
    username: "kahu_ngata",
    display_name: "Kahu Ngata",
    bio: "",
    is_admin: false,
    imageId: "1592234789031-94bf65f630ed",
  },
  {
    key: "priya",
    email: "priya@there.app",
    username: "priya_desai",
    display_name: "Priya Desai",
    bio: "Collecting venue stamps one Friday at a time.",
    is_admin: false,
    imageId: "1627130595904-ebeeb6540a93",
  },
  {
    key: "ben",
    email: "ben@there.app",
    username: "ben_okafor",
    display_name: "Ben Okafor",
    bio: "Here for the comedy, staying for the music.",
    is_admin: false,
    imageId: "1662850886700-4ec19bd30d11",
  },
] as const;

const FOLLOWS: [string, string][] = [
  ["maya", "liam"],
  ["maya", "zoe"],
  ["maya", "kahu"],
  ["liam", "maya"],
  ["liam", "zoe"],
  ["zoe", "maya"],
  ["zoe", "ben"],
  ["kahu", "maya"],
  ["priya", "liam"],
  ["priya", "zoe"],
  ["ben", "maya"],
  ["ben", "priya"],
];

const PERFORMERS = [
  { slug: "nadia-cross", name: "Nadia Cross", performer_type: "comedian", primary_category: "comedy", bio: "Deadpan storytelling comedian, three solo tours deep.", imageId: "1506863530036-1efeddceb993" },
  { slug: "kev-tualau", name: "Kev Tualau", performer_type: "comedian", primary_category: "comedy", bio: "Crowd-work heavy stand-up, not for the front row.", imageId: "1507003211169-0a1dd7228f2d" },
  { slug: "lion-and-compass", name: "Lion & Compass", performer_type: "other", primary_category: "comedy", bio: "Sketch duo known for painfully specific observational bits.", imageId: "1500648767791-00dcc994a43e" },
  { slug: "late-show-collective", name: "Late Show Collective", performer_type: "other", primary_category: "comedy", bio: "Long-form improv troupe running Auckland's longest-standing Friday night show.", imageId: "1609436132311-e4b0c9370469" },
  { slug: "harbour-static", name: "Harbour Static", performer_type: "band", primary_category: "music", bio: "Four-piece guitar band out of West Auckland, three EPs in.", imageId: "1599594407558-957c79005316" },
  { slug: "neon-marlin", name: "Neon Marlin", performer_type: "band", primary_category: "music", bio: "Synth-pop outfit built for big rooms and bigger choruses.", imageId: "1640836907763-1028cf0df896" },
  { slug: "ana-rialto", name: "Ana Rialto", performer_type: "individual", primary_category: "music", bio: "Singer-songwriter, acoustic sets that quiet a whole room.", imageId: "1785150418896-6ec957bec575" },
  { slug: "midnight-ferry", name: "Midnight Ferry", performer_type: "band", primary_category: "music", bio: "Post-punk trio, loud, brief, and reliably sold out.", imageId: "1670743601827-a96d129e8e09" },
  { slug: "small-city-theatre-co", name: "Small City Theatre Co", performer_type: "theatre_company", primary_category: "theatre", bio: "Independent company staging new New Zealand writing.", imageId: "1659150140178-d672b4763fd0" },
  { slug: "the-attic-collective", name: "The Attic Collective", performer_type: "theatre_company", primary_category: "theatre", bio: "Devised physical theatre, always in unconventional spaces.", imageId: "1607503873903-c5e95f80d7b9" },
  { slug: "bright-empire-productions", name: "Bright Empire Productions", performer_type: "production", primary_category: "theatre", bio: "Mid-scale touring productions of contemporary drama.", imageId: "1675859427928-fe41277572b4" },
  { slug: "tui-and-bone", name: "Tui & Bone", performer_type: "theatre_company", primary_category: "theatre", bio: "Two-hander company built around sparse, text-driven work.", imageId: "1549209486-09dafa74f944" },
] as const;

const VENUES = [
  { slug: "karangahape-theatre", name: "Karangahape Theatre", address: "12 Karangahape Road", description: "A converted picture theatre turned mid-size venue, the anchor of K' Road's live scene.", imageId: "1781788991346-65e16c9de974" },
  { slug: "harbour-room", name: "Harbour Room", address: "88 Quay Street", description: "Waterfront function room with a small stage, popular for acoustic sets.", imageId: "1783685189195-92e1363bae65" },
  { slug: "west-park-studio", name: "West Park Studio", address: "4 Titirangi Road", description: "Black-box studio space favoured by touring solo artists and small ensembles.", imageId: "1764643588195-e18878c0a39c" },
  { slug: "queen-street-comedy-club", name: "Queen Street Comedy Club", address: "210 Queen Street", description: "Auckland's dedicated stand-up room, shows most nights of the week.", imageId: "1785682117393-14ecf348b91e" },
  { slug: "tamaki-hall", name: "Tāmaki Hall", address: "56 Tamaki Drive", description: "Community hall with excellent acoustics, home to touring theatre seasons.", imageId: "1781788991292-f7a12927b8e5" },
  { slug: "ponsonby-underground", name: "Ponsonby Underground", address: "23 Ponsonby Road", description: "Basement venue below a Ponsonby Road bar, standing room only.", imageId: "1779449607433-b218633356f7" },
  { slug: "the-civic-annex", name: "The Civic Annex", address: "3 Wellesley Street", description: "The Civic's smaller neighbouring venue, used for theatre and mid-size gigs.", imageId: "1781788990982-7d635339675a" },
  { slug: "wynyard-live", name: "Wynyard Live", address: "1 Jellicoe Street", description: "Large outdoor-adjacent live music venue on the Wynyard Quarter waterfront.", imageId: "1759502418494-bee52af25972" },
] as const;

type SeriesSeed = {
  slug: string;
  title: string;
  category: "comedy" | "music" | "theatre";
  performerSlug: string;
  description: string;
  imageId: string;
  occurrences: {
    key: string;
    venueSlug: string;
    offsetDays: number;
    source?: EventSourceType;
    verification?: VerificationState;
    featured?: boolean; // one of the 5 homepage hero carousel slides
  }[];
};

const SERIES: SeriesSeed[] = [
  {
    slug: "nadia-cross-small-talk",
    title: "Nadia Cross: Small Talk",
    category: "comedy",
    performerSlug: "nadia-cross",
    description: "An hour on making friends as an adult, and mostly failing.",
    imageId: "1728674115193-6febdf9fe365",
    occurrences: [
      { key: "smallTalk1", venueSlug: "queen-street-comedy-club", offsetDays: -18, featured: true },
      { key: "smallTalk2", venueSlug: "queen-street-comedy-club", offsetDays: 12 },
    ],
  },
  {
    slug: "kev-tualau-late-checkout",
    title: "Kev Tualau: Late Checkout",
    category: "comedy",
    performerSlug: "kev-tualau",
    description: "New hour, mostly about being the last one to leave every party.",
    imageId: "1641903806973-17eaf2d2634f",
    occurrences: [{ key: "lateCheckout", venueSlug: "karangahape-theatre", offsetDays: -9 }],
  },
  {
    slug: "lion-and-compass-live",
    title: "Lion & Compass Live",
    category: "comedy",
    performerSlug: "lion-and-compass",
    description: "A new sketch hour, added after fan requests on THERE.",
    imageId: "1647589047037-ba94e650388f",
    occurrences: [
      {
        key: "lionCompass",
        venueSlug: "ponsonby-underground",
        offsetDays: 5,
        source: "community_submitted",
        verification: "officially_verified",
        featured: true,
      },
    ],
  },
  {
    slug: "friday-night-improv",
    title: "Friday Night Improv",
    category: "comedy",
    performerSlug: "late-show-collective",
    description: "Fully improvised, different every week.",
    imageId: "1781788990982-7d635339675a",
    occurrences: [
      { key: "improv1", venueSlug: "queen-street-comedy-club", offsetDays: -40 },
      { key: "improv2", venueSlug: "queen-street-comedy-club", offsetDays: -5 },
    ],
  },
  {
    slug: "harbour-static-low-tide-tour",
    title: "Harbour Static: Low Tide Tour",
    category: "music",
    performerSlug: "harbour-static",
    description: "Touring the new record in full, front to back.",
    imageId: "1499364615650-ec38552f4f34",
    occurrences: [
      { key: "lowTide1", venueSlug: "wynyard-live", offsetDays: -25, source: "venue_supplied", featured: true },
      { key: "lowTide2", venueSlug: "harbour-room", offsetDays: 20 },
    ],
  },
  {
    slug: "neon-marlin-electric-bloom",
    title: "Neon Marlin: Electric Bloom",
    category: "music",
    performerSlug: "neon-marlin",
    description: "Album release show, full band and light rig.",
    imageId: "1526478806334-5fd488fcaabc",
    occurrences: [
      { key: "electricBloom", venueSlug: "wynyard-live", offsetDays: 30, source: "community_submitted" },
    ],
  },
  {
    slug: "ana-rialto-acoustic",
    title: "Ana Rialto Acoustic",
    category: "music",
    performerSlug: "ana-rialto",
    description: "Solo, stripped back, requests taken from the floor.",
    imageId: "1605340406960-f5b496c38b3d",
    occurrences: [
      { key: "rialto1", venueSlug: "harbour-room", offsetDays: -14 },
      { key: "rialto2", venueSlug: "west-park-studio", offsetDays: 8 },
    ],
  },
  {
    slug: "midnight-ferry-night-sailing-tour",
    title: "Midnight Ferry: Night Sailing Tour",
    category: "music",
    performerSlug: "midnight-ferry",
    description: "Forty-five minutes, no support act, earplugs recommended.",
    imageId: "1563841930606-67e2bce48b78",
    occurrences: [
      { key: "nightSailing1", venueSlug: "wynyard-live", offsetDays: -3 },
      { key: "nightSailing2", venueSlug: "the-civic-annex", offsetDays: 25 },
    ],
  },
  {
    slug: "small-city-theatre-glasshouse",
    title: "Glasshouse",
    category: "theatre",
    performerSlug: "small-city-theatre-co",
    description: "A new three-hander about a family selling the family home.",
    imageId: "1503095396549-807759245b35",
    occurrences: [
      { key: "glasshouse1", venueSlug: "karangahape-theatre", offsetDays: -30, source: "there_editorial", featured: true },
      { key: "glasshouse2", venueSlug: "karangahape-theatre", offsetDays: -28 },
    ],
  },
  {
    slug: "the-attic-collective-paper-moon",
    title: "Paper Moon",
    category: "theatre",
    performerSlug: "the-attic-collective",
    description: "Devised physical theatre performed almost entirely in silence.",
    imageId: "1576724196706-3f23f51ea351",
    occurrences: [
      { key: "paperMoon1", venueSlug: "the-civic-annex", offsetDays: -45 },
      { key: "paperMoon2", venueSlug: "the-civic-annex", offsetDays: -43 },
    ],
  },
  {
    slug: "bright-empire-the-wayfinder",
    title: "The Wayfinder",
    category: "theatre",
    performerSlug: "bright-empire-productions",
    description: "A touring drama added to THERE after a community request.",
    imageId: "1759502418494-bee52af25972",
    occurrences: [
      { key: "wayfinder", venueSlug: "tamaki-hall", offsetDays: 14, source: "community_submitted", featured: true },
    ],
  },
  {
    slug: "tui-and-bone-salt",
    title: "Salt",
    category: "theatre",
    performerSlug: "tui-and-bone",
    description: "Two performers, one table, a season about leaving home.",
    imageId: "1514306191717-452ec28c7814",
    occurrences: [
      { key: "salt1", venueSlug: "tamaki-hall", offsetDays: -7 },
      { key: "salt2", venueSlug: "west-park-studio", offsetDays: 35 },
    ],
  },
];

// [requester, title, performerName, venueName, category, offsetDays, notes]
const PENDING_REQUESTS = [
  {
    submittedBy: "ben",
    event_title: "Comedy Zoo Tour",
    performer_name: "Marlon Ives",
    venue_name: "Harbour Room",
    category: "comedy" as const,
    offsetDays: 40,
    notes: "Saw this on their Instagram, would love it added.",
  },
  {
    submittedBy: "priya",
    event_title: "Winter Sessions: Ana Rialto & Friends",
    performer_name: "Ana Rialto",
    venue_name: "West Park Studio",
    category: "music" as const,
    offsetDays: 50,
    notes: "Special one-off with guest support, not on the usual tour listing.",
  },
  {
    submittedBy: "zoe",
    event_title: "Salt (Reprise Season)",
    performer_name: "Tui & Bone",
    venue_name: "Tāmaki Hall",
    category: "theatre" as const,
    offsetDays: 60,
    notes: "Bringing the season back by popular demand apparently.",
  },
];

// Attendance: [userKey, occurrenceKey, rating, review?, isPublic]
const ATTENDANCE: [string, string, number | null, string | undefined, boolean][] = [
  // Maya — demo account, spread across venues incl. a repeat venue (Karangahape Theatre x3)
  ["maya", "glasshouse1", 4.5, "Quietly devastating. Didn't expect to cry at a play about a kitchen table.", true],
  ["maya", "glasshouse2", 4, undefined, true],
  ["maya", "lateCheckout", 4.5, "Kev's crowd work is unmatched, front row survived intact.", true],
  ["maya", "rialto1", 5, "Ana Rialto solo in a room that small should be illegal.", true],
  ["maya", "nightSailing1", 4, "Loud, short, exactly what it promised.", true],
  ["maya", "salt1", 5, "Best thing I've seen at Tāmaki Hall this year.", true],
  // Liam — theatre-leaning
  ["liam", "glasshouse1", 5, "Genuinely the best new NZ play I've seen in years.", true],
  ["liam", "paperMoon1", 4, undefined, true],
  ["liam", "paperMoon2", 4.5, "Went back for a second night, still stunning.", true],
  ["liam", "salt1", 4.5, undefined, true],
  ["liam", "smallTalk1", 3.5, undefined, false],
  // Zoe — music-leaning
  ["zoe", "lowTide1", 4.5, "Harbour Static live is a different band entirely.", true],
  ["zoe", "rialto1", 5, undefined, true],
  ["zoe", "nightSailing1", 3.5, "Great set, venue sound was a bit muddy.", true],
  ["zoe", "improv2", 4, undefined, true],
  // Kahu
  ["kahu", "improv1", 4, undefined, true],
  ["kahu", "improv2", 3.5, undefined, true],
  ["kahu", "lateCheckout", 4, "Solid hour, laughed the whole way through.", true],
  ["kahu", "lowTide1", 4, undefined, false],
  // Priya
  ["priya", "salt1", 5, "Went in knowing nothing, left thinking about it for days.", true],
  ["priya", "paperMoon1", 3.5, undefined, true],
  ["priya", "smallTalk1", 4, undefined, true],
  // Ben
  ["ben", "lateCheckout", 4.5, undefined, true],
  ["ben", "nightSailing1", 4, "Exactly 45 minutes, exactly enough.", true],
  ["ben", "glasshouse2", 4, undefined, true],
];

// Saved events: [userKey, occurrenceKey, status]
const SAVED: [string, string, "interested" | "going"][] = [
  ["maya", "smallTalk2", "going"],
  ["maya", "lowTide2", "interested"],
  ["maya", "nightSailing2", "going"],
  ["liam", "wayfinder", "going"],
  ["liam", "salt2", "interested"],
  ["zoe", "electricBloom", "going"],
  ["zoe", "lionCompass", "interested"],
  ["kahu", "smallTalk2", "interested"],
  ["priya", "rialto2", "going"],
  ["ben", "electricBloom", "interested"],
];

// ---------------------------------------------------------------------------
// 2. Reset
// ---------------------------------------------------------------------------

async function reset() {
  console.log("Clearing previously seeded data…");

  for (const table of [
    "analytics_events",
    "saved_events",
    "attendance",
    "event_requests",
  ] as const) {
    await admin.from(table).delete().not("id", "is", null);
  }
  await admin.from("event_occurrences").delete().not("id", "is", null);
  await admin.from("event_series").delete().not("id", "is", null);
  await admin.from("performers").delete().not("id", "is", null);
  await admin.from("venues").delete().not("id", "is", null);
  await admin.from("follows").delete().not("follower_id", "is", null);
  await admin.from("profiles").delete().not("id", "is", null);

  const { data: existing } = await admin.auth.admin.listUsers({ perPage: 200 });
  const seedEmails = new Set<string>(USERS.map((u) => u.email));
  for (const user of existing?.users ?? []) {
    if (user.email && seedEmails.has(user.email)) {
      await admin.auth.admin.deleteUser(user.id);
    }
  }
}

// ---------------------------------------------------------------------------
// 3. Seed
// ---------------------------------------------------------------------------

async function seed() {
  const userIds = new Map<string, string>();
  for (const u of USERS) {
    const { data, error } = await admin.auth.admin.createUser({
      email: u.email,
      password: DEMO_PASSWORD,
      email_confirm: true,
    });
    if (error || !data.user) throw error ?? new Error(`Failed to create user ${u.email}`);
    userIds.set(u.key, data.user.id);
  }
  console.log(`Created ${userIds.size} auth users.`);

  const { error: profilesError } = await admin.from("profiles").insert(
    USERS.map((u) => ({
      id: userIds.get(u.key)!,
      username: u.username,
      display_name: u.display_name,
      bio: u.bio || null,
      avatar_url: unsplash(u.imageId, 200, 200),
      city: "Auckland",
      is_admin: u.is_admin,
    })),
  );
  if (profilesError) throw profilesError;
  console.log("Created profiles.");

  const { error: followsError } = await admin.from("follows").insert(
    FOLLOWS.map(([follower, following]) => ({
      follower_id: userIds.get(follower)!,
      following_id: userIds.get(following)!,
    })),
  );
  if (followsError) throw followsError;
  console.log(`Created ${FOLLOWS.length} follows.`);

  const performerIds = new Map<string, string>();
  for (const p of PERFORMERS) {
    const { data, error } = await admin
      .from("performers")
      .insert({
        name: p.name,
        slug: p.slug,
        bio: p.bio,
        image_url: unsplash(p.imageId, 800, 800),
        performer_type: p.performer_type,
        primary_category: p.primary_category,
      })
      .select("id")
      .single();
    if (error || !data) throw error;
    performerIds.set(p.slug, data.id);
  }
  console.log(`Created ${performerIds.size} performers.`);

  const venueIds = new Map<string, string>();
  for (const v of VENUES) {
    const { data, error } = await admin
      .from("venues")
      .insert({
        name: v.name,
        slug: v.slug,
        description: v.description,
        address: v.address,
        city: "Auckland",
        country: "New Zealand",
        image_url: unsplash(v.imageId, 1200, 800),
      })
      .select("id")
      .single();
    if (error || !data) throw error;
    venueIds.set(v.slug, data.id);
  }
  console.log(`Created ${venueIds.size} venues.`);

  const occurrenceIds = new Map<string, { id: string; venueId: string }>();
  let occurrenceCount = 0;
  for (const series of SERIES) {
    const { data: seriesRow, error: seriesError } = await admin
      .from("event_series")
      .insert({
        title: series.title,
        slug: series.slug,
        description: series.description,
        poster_url: unsplash(series.imageId, 900, 1200),
        category: series.category,
        performer_id: performerIds.get(series.performerSlug)!,
      })
      .select("id")
      .single();
    if (seriesError || !seriesRow) throw seriesError;

    for (const occ of series.occurrences) {
      const startDatetime = daysFromNow(occ.offsetDays);
      const status: EventStatus = occ.offsetDays < 0 ? "completed" : "scheduled";
      const venueId = venueIds.get(occ.venueSlug)!;
      const { data: occRow, error: occError } = await admin
        .from("event_occurrences")
        .insert({
          slug: `${series.slug}-${occ.key.toLowerCase()}`,
          event_series_id: seriesRow.id,
          venue_id: venueId,
          start_datetime: startDatetime,
          city: "Auckland",
          ticket_url: status === "scheduled" ? `https://tickets.example.com/${series.slug}` : null,
          status,
          source_type: occ.source ?? "admin_created",
          verification_state: occ.verification ?? "unverified",
          is_featured: occ.featured ?? false,
        })
        .select("id")
        .single();
      if (occError || !occRow) throw occError;
      occurrenceIds.set(occ.key, { id: occRow.id, venueId });
      occurrenceCount++;
    }
  }
  console.log(`Created ${occurrenceCount} event occurrences.`);

  // Community requests: 3 approved (linked to the occurrences flagged above) + 3 pending.
  const approvedSpecs = SERIES.flatMap((s) => s.occurrences)
    .filter((o) => o.source === "community_submitted")
    .map((o) => ({ key: o.key }));

  for (const spec of approvedSpecs) {
    const occ = occurrenceIds.get(spec.key)!;
    const { data: occFull } = await admin
      .from("event_occurrences")
      .select("event_series_id, venue_id")
      .eq("id", occ.id)
      .single();
    const { data: seriesFull } = await admin
      .from("event_series")
      .select("title, performer_id")
      .eq("id", occFull!.event_series_id)
      .single();
    const { data: performerFull } = await admin
      .from("performers")
      .select("name")
      .eq("id", seriesFull!.performer_id!)
      .single();
    const { data: venueFull } = await admin
      .from("venues")
      .select("name")
      .eq("id", occFull!.venue_id)
      .single();

    const { data: request, error: requestError } = await admin
      .from("event_requests")
      .insert({
        submitted_by: userIds.get("liam")!,
        event_title: seriesFull!.title,
        performer_name: performerFull?.name ?? null,
        venue_name: venueFull?.name ?? null,
        category: SERIES.find((s) => s.occurrences.some((o) => o.key === spec.key))!.category,
        city: "Auckland",
        status: "approved",
        reviewed_by: userIds.get("maya")!,
        reviewed_at: new Date().toISOString(),
        created_event_occurrence_id: occ.id,
      })
      .select("id")
      .single();
    if (requestError || !request) throw requestError;

    await admin.from("event_occurrences").update({ community_request_id: request.id }).eq("id", occ.id);
  }

  for (const req of PENDING_REQUESTS) {
    const { error } = await admin.from("event_requests").insert({
      submitted_by: userIds.get(req.submittedBy)!,
      event_title: req.event_title,
      performer_name: req.performer_name,
      venue_name: req.venue_name,
      category: req.category,
      city: "Auckland",
      event_date: daysFromNow(req.offsetDays).slice(0, 10),
      event_time: "20:00",
      notes: req.notes,
      status: "pending",
    });
    if (error) throw error;
  }
  console.log(`Created ${approvedSpecs.length + PENDING_REQUESTS.length} event requests.`);

  const { error: attendanceError } = await admin.from("attendance").insert(
    ATTENDANCE.map(([userKey, occKey, rating, review, isPublic]) => ({
      user_id: userIds.get(userKey)!,
      event_occurrence_id: occurrenceIds.get(occKey)!.id,
      attended: true,
      rating,
      review: review ?? null,
      is_public: isPublic,
    })),
  );
  if (attendanceError) throw attendanceError;
  console.log(`Created ${ATTENDANCE.length} attendance records.`);

  const { error: savedError } = await admin.from("saved_events").insert(
    SAVED.map(([userKey, occKey, status]) => ({
      user_id: userIds.get(userKey)!,
      event_occurrence_id: occurrenceIds.get(occKey)!.id,
      status,
    })),
  );
  if (savedError) throw savedError;
  console.log(`Created ${SAVED.length} saved events.`);
}

reset()
  .then(seed)
  .then(() => {
    console.log("\nSeed complete.");
    console.log(`Demo account: ${USERS[0].email} / ${DEMO_PASSWORD} (admin)`);
    console.log("Other accounts share the same password:");
    for (const u of USERS.slice(1)) console.log(`  ${u.email}`);
    process.exit(0);
  })
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
