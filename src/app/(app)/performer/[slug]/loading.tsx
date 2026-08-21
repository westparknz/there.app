import { Skeleton } from "@/components/ui/skeleton";

export default function PerformerLoading() {
  return (
    <div className="mx-auto max-w-3xl pb-16">
      <div className="flex flex-col items-center gap-4 px-4 pt-8">
        <Skeleton className="size-24 rounded-full" />
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-14 w-72 rounded-xl" />
      </div>
    </div>
  );
}
