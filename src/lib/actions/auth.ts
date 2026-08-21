"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { track } from "@/lib/analytics/track";
import { loginSchema, onboardingSchema, signUpSchema } from "@/lib/validations/auth";

export type ActionState = { error?: string; message?: string } | undefined;

export async function signUpAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid details." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: error.message };
  }

  await track("account_created");

  if (!data.session) {
    // Email confirmation is required by the Supabase project's auth
    // settings. There's no confirmed session to onboard yet.
    return {
      message: "Check your email to confirm your account, then log in.",
    };
  }

  redirect("/onboarding");
}

export async function loginAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid details." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return { error: "Incorrect email or password." };
  }

  const next = formData.get("next");
  redirect(typeof next === "string" && next.startsWith("/") ? next : "/home");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function completeOnboardingAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const parsed = onboardingSchema.safeParse({
    username: formData.get("username"),
    display_name: formData.get("display_name"),
    bio: formData.get("bio") || undefined,
    avatar_url: formData.get("avatar_url") || "",
    city: formData.get("city") || "Auckland",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid details." };
  }

  const { error } = await supabase.from("profiles").insert({
    id: user.id,
    username: parsed.data.username,
    display_name: parsed.data.display_name,
    bio: parsed.data.bio || null,
    avatar_url: parsed.data.avatar_url || null,
    city: parsed.data.city,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "That username is already taken." };
    }
    return { error: "Something went wrong creating your profile." };
  }

  await track("onboarding_completed");
  redirect("/home");
}
