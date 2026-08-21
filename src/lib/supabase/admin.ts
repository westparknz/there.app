import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Service-role client that bypasses Row Level Security entirely. Never
 * import this from a Client Component or expose it to the browser — it is
 * only for scripts/seed.ts and narrowly-scoped server-only admin operations
 * (e.g. creating auth users) that a normal RLS-bound client cannot perform.
 */
export function createAdminClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
