import { z } from "zod";

export const eventRequestSchema = z.object({
  event_title: z.string().trim().min(1, { error: "Enter an event title." }).max(200),
  performer_name: z.string().trim().max(200).optional(),
  venue_name: z.string().trim().max(200).optional(),
  category: z.enum(["comedy", "music", "theatre"], { error: "Choose a category." }),
  city: z.string().trim().min(1).default("Auckland"),
  event_date: z.string().trim().optional(),
  event_time: z.string().trim().optional(),
  event_url: z.union([z.url(), z.literal("")]).optional(),
  notes: z.string().trim().max(1000).optional(),
  is_historic: z.boolean().default(false),
});
