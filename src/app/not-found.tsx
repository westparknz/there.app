import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/shared/wordmark";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <Wordmark />
      <div>
        <p className="font-heading text-4xl tracking-wide">Not here</p>
        <p className="mt-2 text-sm text-muted-foreground">
          That page doesn&apos;t exist, or the event may have been removed.
        </p>
      </div>
      <Button nativeButton={false} render={<Link href="/discover" />}>
        <Compass className="size-4" />
        Explore events
      </Button>
    </div>
  );
}
