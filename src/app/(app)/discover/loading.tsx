import { Skeleton } from "@/components/ui/skeleton";

export default function DiscoverLoading() {
  return (
    <div className="pt-6">
      <Skeleton className="mx-4 h-8 w-32 md:mx-0" />
      <div className="mx-4 mt-4 space-y-3 md:mx-0">
        <Skeleton className="h-9 w-full" />
        <div className="flex gap-2">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-7 w-28" />
        </div>
      </div>
      {Array.from({ length: 2 }, (_, i) => (
        <div key={i} className="py-4">
          <Skeleton className="mx-4 mb-3 h-6 w-40 md:mx-0" />
          <div className="flex gap-4 overflow-hidden px-4 md:px-0">
            {Array.from({ length: 4 }, (_, j) => (
              <Skeleton key={j} className="aspect-[3/4] w-56 shrink-0 rounded-xl" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
