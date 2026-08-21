"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZES = { sm: "size-3.5", md: "size-5", lg: "size-7" } as const;

/**
 * Renders 5 stars supporting half-star fills. In interactive mode each star
 * is split into a left/right hit target so half-star increments (0.5–5) are
 * a single click, matching the brief's rating scale.
 */
export function StarRating({
  value,
  onChange,
  size = "md",
  className,
}: {
  value: number | null;
  onChange?: (value: number) => void;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const interactive = !!onChange;
  const rating = value ?? 0;

  return (
    <div
      className={cn("flex items-center gap-0.5", className)}
      role={interactive ? "radiogroup" : "img"}
      aria-label={interactive ? "Rating" : `Rated ${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }, (_, i) => i + 1).map((star) => {
        const fill = Math.max(0, Math.min(1, rating - (star - 1))); // 0, 0.5, or 1
        return (
          <span key={star} className={cn("relative inline-block", SIZES[size])}>
            <Star
              className={cn(SIZES[size], "text-muted-foreground")}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span
              className="absolute inset-0 overflow-hidden"
              style={{ width: `${fill * 100}%` }}
              aria-hidden="true"
            >
              <Star className={cn(SIZES[size], "fill-brand text-brand")} strokeWidth={1.5} />
            </span>
            {interactive && (
              <>
                <button
                  type="button"
                  aria-label={`${star - 0.5} stars`}
                  onClick={() => onChange(star - 0.5)}
                  className="absolute inset-y-0 left-0 w-1/2 cursor-pointer"
                />
                <button
                  type="button"
                  aria-label={`${star} stars`}
                  onClick={() => onChange(star)}
                  className="absolute inset-y-0 right-0 w-1/2 cursor-pointer"
                />
              </>
            )}
          </span>
        );
      })}
    </div>
  );
}
