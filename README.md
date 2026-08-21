# THERE

**Remember every night you were THERE.**

A social discovery, logging, rating, and identity platform built around live
events — comedy, music, and theatre — starting in Auckland, New Zealand.
Think *Letterboxd for live events*: discover a show, mark that you were
THERE, rate and review it, and build a record of your live-event history
that your friends can see.

This is a working MVP, not a static prototype — every action (attendance,
ratings, follows, saves, event requests) persists to a real Postgres
database via Supabase and is enforced by Row Level Security.

---

## Tech stack

- **Next.js 16** (App Router, TypeScript, Turbopack)
- **Tailwind CSS v4** + **shadcn/ui** (built on [Base UI](https://base-ui.com), not Radix — see note below)
- **Supabase**: Postgres, Auth, and Row Level Security
- **Lucide** icons, **date-fns**, **Zod**
- Server Actions for all mutations (no separate API layer)

> **Base UI, not Radix.** This project's shadcn/ui components are generated
> against [Base UI](https://base-ui.com/) rather than Radix. The main
> practical difference: instead of `asChild`, composable components take a
> `render` prop, e.g. `<Button render={<Link href="/foo" />}>Text</Button>`.
> Keep this in mind if you add more shadcn components later.

---

## Project structure

```
src/
  app/
    (auth)/            sign-up, login, onboarding — unauthenticated shell
    (app)/              home, discover, add, activity, profile, saved,
                          passport, event/[slug], performer/[slug],
                          venue/[slug] — shared bottom-nav/sidebar shell
    admin/               protected admin area (requests, events, performers, venues)
  components/
    ui/                  shadcn primitives
    nav/, event/, venue/, performer/, profile/, activity/, discover/,
    requests/, admin/, shared/
  lib/
    supabase/            client.ts (browser), server.ts (RLS-bound), admin.ts (service role)
    actions/             Server Actions, grouped by domain
    queries/              read helpers, grouped by domain
    analytics/track.ts    minimal analytics (see below)
    validations/          Zod schemas
  types/                 database.ts (hand-written DB types), domain.ts (composed query shapes)
  proxy.ts                route protection + session refresh (Next 16 renamed "middleware" to "proxy")
supabase/
  migrations/             0001_schema.sql, 0002_rls.sql — run these in order
scripts/
  seed.ts                 demo data script (see below)
```

---

## Local setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create a Supabase project

Go to [supabase.com](https://supabase.com), create a free project, and open
**Settings → API**. You'll need:

- **Project URL**
- **anon / publishable key**
- **service_role / secret key** (⚠️ never expose this to the browser)

### 3. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and
`SUPABASE_SERVICE_ROLE_KEY` from step 2.

By default, Supabase requires email confirmation on sign-up. For local demo
purposes, turn this off so new accounts can log in immediately: in the
Supabase dashboard, go to **Authentication → Providers → Email** and
disable **Confirm email**. (The seed script's accounts are created
pre-confirmed either way.)

### 4. Run the database migrations

In the Supabase dashboard, open the **SQL Editor** and run, in order:

1. `supabase/migrations/0001_schema.sql`
2. `supabase/migrations/0002_rls.sql`

(If you have the [Supabase CLI](https://supabase.com/docs/guides/cli) linked
to this project, `supabase db push` works too — there's no separate
`config.toml` in this repo, so link an existing project first.)

### 5. Seed demo data

```bash
npm run seed
```

This resets and repopulates: 6 demo users (one of them an admin), 12
performers, 8 venues, 20 event occurrences across comedy/music/theatre,
attendance with ratings and reviews, saved/going events, follow
relationships, and 3 pending + 3 approved community event requests. Safe to
re-run any time — it deletes previously-seeded rows first.

It prints the demo accounts' emails on completion. All seeded accounts
share the password in `SEED_DEMO_PASSWORD` (`.env.example` default:
`there-demo-2026`).

**Demo / admin account:** `maya@there.app` — this account also has
`is_admin = true`, so you can explore both the consumer app and `/admin`
from one login.

### 6. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## The core loop

1. Sign up → complete onboarding (username, display name, city).
2. Browse **Discover**, open an event.
3. **Save** or mark **Going** on an upcoming event, or **I was THERE** on a
   past one.
4. Rate (half-star increments, 0.5–5), write an optional review, choose
   whether it's public.
5. It shows up in your **Diary**, the event's "X people were THERE" count
   updates, the venue is added to your **Venue Passport** (or its visit
   count increments if you'd been there before), and — if public — it
   appears in your followers' **Activity** feed.
6. Missing a show? Submit it from **Add**; an admin approves it from
   `/admin/requests`, which creates the live event and tags it
   **Community requested**.

---

## Database model

See `supabase/migrations/0001_schema.sql` for the full schema and
`0002_rls.sql` for policies (each policy has a comment explaining its
intent). Summary:

- **profiles** — one per `auth.users` row, created during onboarding (not
  by a trigger), so the user picks their own username first.
- **follows**, **performers**, **venues**, **event_series** (the
  show/tour/production concept), **event_occurrences** (the specific
  date+venue instance someone attends — a 3-night run is 3 rows, one
  series).
- **attendance** — "I was THERE": rating, review, public/private,
  `unique(user_id, event_occurrence_id)`.
- **saved_events** — `saved` or `going`, same uniqueness constraint.
- **event_requests** — community submissions; approving one creates a real
  `event_occurrences` row and links back via `community_request_id`.
- **analytics_events** — minimal event log (see below).
- **user_venue_visits** — a view (not a table) computing the Venue Passport
  from `attendance`, so visit counts can never drift from reality.

**RLS model:** catalog tables (profiles, performers, venues, series,
occurrences) are publicly readable and admin-writable. User-generated rows
(attendance, saved_events, follows, event_requests) are writable only by
their owner; attendance additionally respects an `is_public` flag — a
private entry is visible only to its owner, though it still counts toward
public aggregate numbers (computed server-side via `count()`, not by
exposing the row). A Postgres trigger blocks a user from setting their own
`is_admin` flag through the normal profile-update path.

---

## Analytics

Deliberately minimal: `src/lib/analytics/track.ts` exports one `track()`
function, called from Server Actions and pages, that writes a row to the
`analytics_events` table (and logs to the console in development). Tracked
events match the brief: `account_created`, `onboarding_completed`,
`event_viewed`, `event_saved`, `event_marked_going`, `attendance_logged`,
`rating_added`, `review_added`, `user_followed`, `venue_stamp_unlocked`,
`event_requested`. Swap the body of `track()` for a real provider
(PostHog, etc.) later — every call site stays the same.

---

## Deployment

Deploys to [Vercel](https://vercel.com) with no special configuration:

1. Push this repo to GitHub.
2. Import it in Vercel.
3. Add the three Supabase env vars (+ `SEED_DEMO_PASSWORD` if you want it
   available at build time, though it's only used by the seed script) in
   the Vercel project's environment variables.
4. Deploy. Run migrations/seed against the same Supabase project beforehand
   (steps 4–5 above) — Vercel doesn't run them for you.

---

## Known limitations

- **Profile images / posters are URL fields, not uploads.** No Supabase
  Storage integration yet — paste an image URL. Seed data uses
  `picsum.photos` placeholders.
- **Search is in-memory, not full-text.** `searchEvents()` fetches the
  (small, MVP-scale) event catalog and filters in JS rather than fighting
  PostgREST's cross-table filter syntax. Fine at dozens–hundreds of rows;
  would need a real search index at scale.
- **Manual admin event creation makes one occurrence per submission.** To
  add a second night of the same run, create the event again — there's no
  "add another date to this series" flow yet.
- **No email confirmation flow is exercised.** The sign-up form handles the
  "check your email" state, but there's no UI for confirming — you're
  expected to disable email confirmation for local/demo use (see setup
  step 3).
- Everything from the brief's explicit "out of scope" list is, in fact,
  out of scope: ticketing/payments, DMs, push notifications, photo/video
  uploads, map-based discovery, AI recommendations, private profiles, etc.

## Suggested next priorities

1. Supabase Storage for avatar/poster uploads.
2. Postgres full-text search (or a search service) once the catalog grows.
3. Multi-occurrence creation in the admin "create event" flow.
4. Push/email notifications for follow activity and saved-event reminders.
5. Organiser accounts and verified performer/venue claiming.
