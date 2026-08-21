"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { track } from "@/lib/analytics/track";

export type FollowActionState = { error?: string; success?: boolean } | undefined;

export async function followAction(
  _prevState: FollowActionState,
  formData: FormData,
): Promise<FollowActionState> {
  const targetUserId = formData.get("target_user_id");
  const targetUsername = formData.get("target_username");
  if (typeof targetUserId !== "string" || typeof targetUsername !== "string") {
    return { error: "Invalid request." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be logged in." };
  if (user.id === targetUserId) return { error: "You can't follow yourself." };

  const { error } = await supabase
    .from("follows")
    .insert({ follower_id: user.id, following_id: targetUserId });
  if (error) return { error: "Couldn't follow. Try again." };

  await track("user_followed", { target_user_id: targetUserId });
  revalidatePath(`/profile/${targetUsername}`);
  revalidatePath("/activity");
  return { success: true };
}

export async function unfollowAction(
  _prevState: FollowActionState,
  formData: FormData,
): Promise<FollowActionState> {
  const targetUserId = formData.get("target_user_id");
  const targetUsername = formData.get("target_username");
  if (typeof targetUserId !== "string" || typeof targetUsername !== "string") {
    return { error: "Invalid request." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be logged in." };

  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("follower_id", user.id)
    .eq("following_id", targetUserId);
  if (error) return { error: "Couldn't unfollow. Try again." };

  revalidatePath(`/profile/${targetUsername}`);
  revalidatePath("/activity");
  return { success: true };
}
