import { Skeleton } from "@/components/ui/skeleton";

export default function VenueLoading() {
  return (
    <div className="mx-auto max-w-3xl pb-16">
      <Skeleton className="aspect-[16/9] w-full md:aspect-[21/9]" />
      <div className="px-4 md:px-0">
        <Skeleton className="mt-3 h-9 w-2/3" />
        <Skeleton className="mt-2 h-4 w-1/2" />
        <Skeleton className="mt-4 h-14 w-full rounded-xl" />
      </div>
    </div>
  );
}
