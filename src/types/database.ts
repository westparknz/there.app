// Hand-written types mirroring supabase/migrations/0001_schema.sql.
// Shaped like the output of `supabase gen types typescript` so
// `createClient<Database>()` gets full query typing without needing the
// Supabase CLI hooked up to a live project. `Relationships: []` on every
// table/view is required by postgrest-js's GenericTable/GenericView
// constraints even though we don't use the FK-embedding query syntax.

export type PerformerType =
  | "individual"
  | "band"
  | "comedian"
  | "theatre_company"
  | "production"
  | "other";

export type EventCategory = "comedy" | "music" | "theatre";

export type EventStatus = "scheduled" | "completed" | "cancelled" | "postponed";

export type EventSourceType =
  | "official_import"
  | "venue_supplied"
  | "performer_supplied"
  | "there_editorial"
  | "community_submitted"
  | "admin_created";

export type VerificationState = "unverified" | "community_confirmed" | "officially_verified";

export type SavedEventStatus = "interested" | "going";

export type EventRequestStatus = "pending" | "approved" | "rejected" | "duplicate";

export type ListType = "event" | "performer" | "venue";

export type ListVisibility = "public" | "private";

export type EventMediaType = "photo" | "video";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          display_name: string;
          bio: string | null;
          avatar_url: string | null;
          city: string;
          is_admin: boolean;
          created_at: string;
        };
        Insert: {
          id: string;
          username: string;
          display_name: string;
          bio?: string | null;
          avatar_url?: string | null;
          city?: string;
          is_admin?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      follows: {
        Row: {
          follower_id: string;
          following_id: string;
          created_at: string;
        };
        Insert: {
          follower_id: string;
          following_id: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["follows"]["Insert"]>;
        Relationships: [];
      };
      performers: {
        Row: {
          id: string;
          name: string;
          slug: string;
          bio: string | null;
          image_url: string | null;
          performer_type: PerformerType;
          primary_category: EventCategory;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          bio?: string | null;
          image_url?: string | null;
          performer_type: PerformerType;
          primary_category: EventCategory;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["performers"]["Insert"]>;
        Relationships: [];
      };
      venues: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          address: string | null;
          city: string;
          country: string;
          image_url: string | null;
          latitude: number | null;
          longitude: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          address?: string | null;
          city?: string;
          country?: string;
          image_url?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["venues"]["Insert"]>;
        Relationships: [];
      };
      event_series: {
        Row: {
          id: string;
          title: string;
          slug: string;
          description: string | null;
          poster_url: string | null;
          category: EventCategory;
          performer_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          description?: string | null;
          poster_url?: string | null;
          category: EventCategory;
          performer_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["event_series"]["Insert"]>;
        Relationships: [];
      };
      event_occurrences: {
        Row: {
          id: string;
          slug: string;
          event_series_id: string;
          venue_id: string;
          start_datetime: string;
          end_datetime: string | null;
          city: string;
          ticket_url: string | null;
          status: EventStatus;
          source_type: EventSourceType;
          verification_state: VerificationState;
          is_featured: boolean;
          community_request_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          event_series_id: string;
          venue_id: string;
          start_datetime: string;
          end_datetime?: string | null;
          city?: string;
          ticket_url?: string | null;
          status?: EventStatus;
          source_type?: EventSourceType;
          verification_state?: VerificationState;
          is_featured?: boolean;
          community_request_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["event_occurrences"]["Insert"]>;
        Relationships: [];
      };
      attendance: {
        Row: {
          id: string;
          user_id: string;
          event_occurrence_id: string;
          attended: boolean;
          rating: number | null;
          review: string | null;
          favourite_memory: string | null;
          is_public: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          event_occurrence_id: string;
          attended?: boolean;
          rating?: number | null;
          review?: string | null;
          favourite_memory?: string | null;
          is_public?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["attendance"]["Insert"]>;
        Relationships: [];
      };
      saved_events: {
        Row: {
          id: string;
          user_id: string;
          event_occurrence_id: string;
          status: SavedEventStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          event_occurrence_id: string;
          status?: SavedEventStatus;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["saved_events"]["Insert"]>;
        Relationships: [];
      };
      event_requests: {
        Row: {
          id: string;
          submitted_by: string;
          event_title: string;
          performer_name: string | null;
          venue_name: string | null;
          category: EventCategory;
          city: string;
          event_date: string | null;
          event_time: string | null;
          event_url: string | null;
          notes: string | null;
          is_historic: boolean;
          status: EventRequestStatus;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_event_occurrence_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          submitted_by: string;
          event_title: string;
          performer_name?: string | null;
          venue_name?: string | null;
          category: EventCategory;
          city?: string;
          event_date?: string | null;
          event_time?: string | null;
          event_url?: string | null;
          notes?: string | null;
          is_historic?: boolean;
          status?: EventRequestStatus;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_event_occurrence_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["event_requests"]["Insert"]>;
        Relationships: [];
      };
      analytics_events: {
        Row: {
          id: string;
          user_id: string | null;
          event_name: string;
          properties: Record<string, unknown> | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          event_name: string;
          properties?: Record<string, unknown> | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["analytics_events"]["Insert"]>;
        Relationships: [];
      };
      request_supporters: {
        Row: {
          id: string;
          request_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          request_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["request_supporters"]["Insert"]>;
        Relationships: [];
      };
      review_likes: {
        Row: {
          id: string;
          attendance_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          attendance_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["review_likes"]["Insert"]>;
        Relationships: [];
      };
      review_comments: {
        Row: {
          id: string;
          attendance_id: string;
          user_id: string;
          body: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          attendance_id: string;
          user_id: string;
          body: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["review_comments"]["Insert"]>;
        Relationships: [];
      };
      lists: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          slug: string;
          description: string | null;
          list_type: ListType;
          visibility: ListVisibility;
          is_ranked: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          slug: string;
          description?: string | null;
          list_type: ListType;
          visibility?: ListVisibility;
          is_ranked?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["lists"]["Insert"]>;
        Relationships: [];
      };
      list_items: {
        Row: {
          id: string;
          list_id: string;
          position: number;
          event_series_id: string | null;
          performer_id: string | null;
          venue_id: string | null;
          optional_note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          list_id: string;
          position: number;
          event_series_id?: string | null;
          performer_id?: string | null;
          venue_id?: string | null;
          optional_note?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["list_items"]["Insert"]>;
        Relationships: [];
      };
      list_likes: {
        Row: {
          id: string;
          list_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          list_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["list_likes"]["Insert"]>;
        Relationships: [];
      };
      list_saves: {
        Row: {
          id: string;
          list_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          list_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["list_saves"]["Insert"]>;
        Relationships: [];
      };
      list_comments: {
        Row: {
          id: string;
          list_id: string;
          user_id: string;
          body: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          list_id: string;
          user_id: string;
          body: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["list_comments"]["Insert"]>;
        Relationships: [];
      };
      event_media: {
        Row: {
          id: string;
          event_occurrence_id: string;
          user_id: string;
          media_type: EventMediaType;
          storage_path: string;
          caption: string | null;
          is_public: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_occurrence_id: string;
          user_id: string;
          media_type: EventMediaType;
          storage_path: string;
          caption?: string | null;
          is_public?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["event_media"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: {
      user_venue_visits: {
        Row: {
          user_id: string;
          venue_id: string;
          visit_count: number;
          first_visit: string;
          last_visit: string;
        };
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
