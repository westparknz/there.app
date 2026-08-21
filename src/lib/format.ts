import { format, isSameYear } from "date-fns";

/** "Fri 12 Jun · 8:00pm" style, dropping the year when it's the current one. */
export function formatEventDateTime(iso: string): string {
  const date = new Date(iso);
  const datePart = format(date, isSameYear(date, new Date()) ? "EEE d MMM" : "EEE d MMM yyyy");
  const timePart = format(date, "h:mmaaa").toLowerCase();
  return `${datePart} · ${timePart}`;
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  return format(date, isSameYear(date, new Date()) ? "d MMM" : "d MMM yyyy");
}

export function formatRating(rating: number | null): string {
  if (rating == null) return "—";
  return rating.toFixed(1);
}

export function formatCount(count: number, singular: string, plural = `${singular}s`): string {
  return `${count.toLocaleString()} ${count === 1 ? singular : plural}`;
}

/** URL-safe slug from a title/name, e.g. for admin-created records. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
