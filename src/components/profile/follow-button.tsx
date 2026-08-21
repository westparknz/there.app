"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { followAction, unfollowAction } from "@/lib/actions/follow";

export function FollowButton({
  targetUserId,
  targetUsername,
  initiallyFollowing,
}: {
  targetUserId: string;
  targetUsername: string;
  initiallyFollowing: boolean;
}) {
  const [following, setFollowing] = useState(initiallyFollowing);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const formData = new FormData();
    formData.set("target_user_id", targetUserId);
    formData.set("target_username", targetUsername);

    startTransition(async () => {
      const result = following
        ? await unfollowAction(undefined, formData)
        : await followAction(undefined, formData);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      setFollowing((f) => !f);
    });
  }

  return (
    <Button variant={following ? "outline" : "default"} disabled={pending} onClick={toggle}>
      {following ? "Following" : "Follow"}
    </Button>
  );
}
