"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { Venue } from "@/lib/queries/venues";

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "music", label: "Music" },
  { value: "comedy", label: "Comedy" },
  { value: "theatre", label: "Theatre" },
];

export function DiscoverFilters({ venues }: { venues: Venue[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get("category") ?? "all";

  function setParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "all") params.set(key, value);
    else params.delete(key);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex flex-col gap-3 px-4 md:px-0">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const q = (new FormData(e.currentTarget).get("q") as string) ?? "";
          setParam("q", q.trim() || null);
        }}
        className="relative"
      >
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          name="q"
          defaultValue={searchParams.get("q") ?? ""}
          placeholder="Search events, performers, venues…"
          className="pl-9"
          aria-label="Search"
        />
      </form>

      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => setParam("category", c.value)}
            aria-pressed={activeCategory === c.value}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              activeCategory === c.value
                ? "bg-foreground text-background"
                : "bg-secondary text-foreground hover:bg-secondary/70",
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Tabs
          value={searchParams.get("when") ?? "upcoming"}
          onValueChange={(v) => setParam("when", v === "upcoming" ? null : v)}
        >
          <TabsList>
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="past">Past</TabsTrigger>
          </TabsList>
        </Tabs>

        <Select
          value={searchParams.get("venue") ?? "all"}
          onValueChange={(v) => setParam("venue", v)}
        >
          <SelectTrigger size="sm" className="w-auto">
            <SelectValue placeholder="Venue" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All venues</SelectItem>
            {venues.map((venue) => (
              <SelectItem key={venue.id} value={venue.slug}>
                {venue.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
