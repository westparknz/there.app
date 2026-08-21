import { cn } from "@/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-heading text-2xl tracking-wide text-foreground",
        className,
      )}
    >
      THERE
    </span>
  );
}
