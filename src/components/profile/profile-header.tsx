import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { FollowButton } from "@/components/profile/follow-button";
import type { Profile, ProfileStats } from "@/lib/queries/profiles";

export function ProfileHeader({
  profile,
  stats,
  isOwner,
  viewerId,
  viewerFollows,
}: {
  profile: Profile;
  stats: ProfileStats;
  isOwner: boolean;
  viewerId: string | null;
  viewerFollows: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 pt-8 text-center md:px-0">
      <Avatar className="size-24">
        <AvatarImage src={profile.avatar_url ?? undefined} alt="" />
        <AvatarFallback className="text-2xl">{profile.display_name.slice(0, 1)}</AvatarFallback>
      </Avatar>
      <div>
        <h1 className="font-heading text-3xl tracking-wide">{profile.display_name}</h1>
        <p className="text-sm text-muted-foreground">
          @{profile.username} · {profile.city}
        </p>
      </div>

      {profile.bio && <p className="max-w-sm text-sm text-foreground/90">{profile.bio}</p>}

      <div className="flex items-center gap-5 text-sm">
        <Link href={`/profile/${profile.username}/followers`} className="hover:text-brand">
          <strong className="font-semibold">{stats.followerCount}</strong>{" "}
          <span className="text-muted-foreground">followers</span>
        </Link>
        <Link href={`/profile/${profile.username}/following`} className="hover:text-brand">
          <strong className="font-semibold">{stats.followingCount}</strong>{" "}
          <span className="text-muted-foreground">following</span>
        </Link>
        <span>
          <strong className="font-semibold">{stats.eventsAttended}</strong>{" "}
          <span className="text-muted-foreground">attended</span>
        </span>
        <span>
          <strong className="font-semibold">{stats.venuesVisited}</strong>{" "}
          <span className="text-muted-foreground">venues</span>
        </span>
      </div>

      {stats.eventsAttended > 0 && (
        <div className="flex flex-wrap justify-center gap-1.5 text-xs text-muted-foreground">
          <span className="rounded-full border border-border px-2 py-0.5">
            Comedy {stats.categoryCounts.comedy}
          </span>
          <span className="rounded-full border border-border px-2 py-0.5">
            Music {stats.categoryCounts.music}
          </span>
          <span className="rounded-full border border-border px-2 py-0.5">
            Theatre {stats.categoryCounts.theatre}
          </span>
        </div>
      )}

      {!isOwner && viewerId && (
        <FollowButton
          targetUserId={profile.id}
          targetUsername={profile.username}
          initiallyFollowing={viewerFollows}
        />
      )}
    </div>
  );
}
