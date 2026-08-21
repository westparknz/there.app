import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { FeedUser } from "@/lib/queries/feed";

export function FriendsRow({ label, friends }: { label: string; friends: FeedUser[] }) {
  if (friends.length === 0) return null;

  return (
    <div className="flex items-center gap-2">
      <div className="flex -space-x-2">
        {friends.slice(0, 5).map((f) => (
          <Link key={f.username} href={`/profile/${f.username}`}>
            <Avatar className="size-6 border-2 border-background">
              <AvatarImage src={f.avatar_url ?? undefined} alt="" />
              <AvatarFallback className="text-[10px]">{f.display_name.slice(0, 1)}</AvatarFallback>
            </Avatar>
          </Link>
        ))}
      </div>
      <span className="text-sm text-muted-foreground">
        {friends
          .slice(0, 3)
          .map((f) => f.display_name)
          .join(", ")}
        {friends.length > 3 ? ` +${friends.length - 3} more` : ""} {label}
      </span>
    </div>
  );
}
