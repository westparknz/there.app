import type {
  EventCategory,
  EventSourceType,
  EventStatus,
  PerformerType,
  VerificationState,
} from "./database";

export interface VenueSummary {
  id: string;
  name: string;
  slug: string;
  city: string;
  image_url: string | null;
}

export interface PerformerSummary {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  performer_type: PerformerType;
}

export interface EventSeriesSummary {
  id: string;
  title: string;
  slug: string;
  poster_url: string | null;
  category: EventCategory;
  description: string | null;
}

/** Shape returned by queries embedding event_series(performers) + venues. */
export interface EventOccurrenceWithDetails {
  id: string;
  slug: string;
  start_datetime: string;
  end_datetime: string | null;
  city: string;
  ticket_url: string | null;
  status: EventStatus;
  source_type: EventSourceType;
  verification_state: VerificationState;
  community_request_id: string | null;
  event_series: EventSeriesSummary & { performers: PerformerSummary | null };
  venues: VenueSummary;
}

export interface RatingDistributionBucket {
  rating: number;
  count: number;
}

export interface EventStats {
  attendedCount: number;
  memoryCount: number;
  averageRating: number | null;
  ratingCount: number;
  distribution: RatingDistributionBucket[];
}

export interface ReviewWithAuthor {
  id: string;
  rating: number | null;
  review: string;
  created_at: string;
  updated_at: string;
  profiles: {
    username: string;
    display_name: string;
    avatar_url: string | null;
  };
}

/** One row from `attendance`, with just enough event context for diary/reviews lists. */
export interface DiaryEntry {
  id: string;
  rating: number | null;
  review: string | null;
  favourite_memory: string | null;
  is_public: boolean;
  created_at: string;
  event_occurrences: {
    id: string;
    slug: string;
    start_datetime: string;
    event_series: EventSeriesSummary & { performers: PerformerSummary | null };
    venues: VenueSummary;
  };
}

export interface SavedEventEntry {
  id: string;
  status: "interested" | "going";
  created_at: string;
  event_occurrences: {
    id: string;
    slug: string;
    start_datetime: string;
    event_series: EventSeriesSummary & { performers: PerformerSummary | null };
    venues: VenueSummary;
  };
}

/** One row from the public "Just Logged" rail — readable while logged out. */
export interface JustLoggedItem {
  id: string;
  kind: "attendance" | "memory";
  rating: number | null;
  review: string | null;
  favourite_memory: string | null;
  created_at: string;
  profile: { username: string; display_name: string; avatar_url: string | null };
  event: {
    slug: string;
    title: string;
    poster_url: string | null;
    performerName: string | null;
    venueName: string;
  };
}

interface ContentAuthor {
  username: string;
  display_name: string;
  avatar_url: string | null;
}

/**
 * "Friend" = mutual follow, "following" = one-way, "mutual" = someone
 * followed by several people the viewer follows but not directly
 * connected. Ranking priority is friend > following > mutual > null.
 */
export type ContentRelationship = "friend" | "following" | "mutual" | null;

/**
 * One tile in an event's content grid — photos/videos (their own rows) and
 * reviews/memories (fields on `attendance`) unified into one feed so the
 * page reads as a single dense record of the night, not separate lists.
 */
export type EventContentItem =
  | {
      kind: "photo";
      id: string;
      url: string;
      caption: string | null;
      created_at: string;
      profile: ContentAuthor;
      attended: boolean;
      /** Viewer's relationship to the contributor — drives both ranking and the subtle "· Friend" style label. `null` for anonymous viewers or no connection. */
      relationship: ContentRelationship;
    }
  | {
      kind: "video";
      id: string;
      url: string;
      caption: string | null;
      created_at: string;
      profile: ContentAuthor;
      attended: boolean;
      /** Viewer's relationship to the contributor — drives both ranking and the subtle "· Friend" style label. `null` for anonymous viewers or no connection. */
      relationship: ContentRelationship;
    }
  | {
      kind: "review";
      id: string;
      text: string;
      rating: number | null;
      created_at: string;
      profile: ContentAuthor;
      attended: boolean;
      /** Viewer's relationship to the contributor — drives both ranking and the subtle "· Friend" style label. `null` for anonymous viewers or no connection. */
      relationship: ContentRelationship;
    }
  | {
      kind: "memory";
      id: string;
      text: string;
      created_at: string;
      profile: ContentAuthor;
      attended: boolean;
      /** Viewer's relationship to the contributor — drives both ranking and the subtle "· Friend" style label. `null` for anonymous viewers or no connection. */
      relationship: ContentRelationship;
    };

export interface VenuePassportEntry {
  venue: VenueSummary;
  visit_count: number;
  first_visit: string;
  last_visit: string;
}
