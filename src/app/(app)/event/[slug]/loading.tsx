import { Skeleton } from "@/components/ui/skeleton";

export default function EventLoading() {
  return (
    <div className="mx-auto max-w-3xl pb-16">
      <Skeleton className="aspect-[16/10] w-full md:aspect-[21/9]" />
      <div className="px-4 md:px-0">
        <Skeleton className="mt-3 h-5 w-24" />
        <Skeleton className="mt-3 h-10 w-3/4" />
        <Skeleton className="mt-2 h-5 w-40" />
        <div className="mt-4 space-y-2">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="mt-5 h-14 w-full rounded-xl" />
        <div className="mt-5 flex gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-24" />
        </div>
      </div>
    </div>
  );
}
