import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Returns the signed-in admin user, or null. Every admin write action checks this first. */
export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .maybeSingle();
  return profile?.is_admin ? user : null;
}
