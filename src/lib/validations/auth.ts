import { z } from "zod";

export const signUpSchema = z.object({
  email: z.email({ error: "Enter a valid email address." }),
  password: z
    .string()
    .min(8, { error: "Password must be at least 8 characters." }),
});

export const loginSchema = z.object({
  email: z.email({ error: "Enter a valid email address." }),
  password: z.string().min(1, { error: "Enter your password." }),
});

export const onboardingSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, { error: "Username must be at least 3 characters." })
    .max(30, { error: "Username must be at most 30 characters." })
    .regex(/^[a-z0-9_]+$/, {
      error: "Use lowercase letters, numbers, and underscores only.",
    }),
  display_name: z
    .string()
    .trim()
    .min(1, { error: "Enter a display name." })
    .max(60, { error: "Display name must be at most 60 characters." }),
  bio: z.string().trim().max(280, { error: "Bio must be at most 280 characters." }).optional(),
  avatar_url: z.url({ error: "Enter a valid URL." }).optional().or(z.literal("")),
  city: z.string().trim().min(1).default("Auckland"),
});
