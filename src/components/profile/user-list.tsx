import Link from "next/link";
import { Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmptyState } from "@/components/shared/empty-state";
import type { Profile } from "@/lib/queries/profiles";

export function UserList({ users, emptyMessage }: { users: Profile[]; emptyMessage: string }) {
  if (users.length === 0) {
    return <EmptyState icon={Users} title={emptyMessage} />;
  }

  return (
    <ul className="divide-y divide-border">
      {users.map((user) => (
        <li key={user.id}>
          <Link href={`/profile/${user.username}`} className="flex items-center gap-3 py-3 hover:bg-secondary/40">
            <Avatar className="size-10">
              <AvatarImage src={user.avatar_url ?? undefined} alt="" />
              <AvatarFallback>{user.display_name.slice(0, 1)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="line-clamp-1 text-sm font-medium">{user.display_name}</p>
              <p className="line-clamp-1 text-xs text-muted-foreground">@{user.username}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
