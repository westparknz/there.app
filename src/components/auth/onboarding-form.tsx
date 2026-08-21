"use client";

import { useActionState } from "react";
import { completeOnboardingAction } from "@/lib/actions/auth";
import { AvatarUpload } from "@/components/auth/avatar-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function OnboardingForm() {
  const [state, formAction, pending] = useActionState(completeOnboardingAction, undefined);

  return (
    <form action={formAction} className="space-y-4">
      <AvatarUpload />
      <div className="space-y-2">
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          name="username"
          placeholder="maya_attends"
          pattern="[a-z0-9_]+"
          minLength={3}
          maxLength={30}
          required
        />
        <p className="text-xs text-muted-foreground">
          Lowercase letters, numbers, underscores. This is your profile URL.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="display_name">Display name</Label>
        <Input id="display_name" name="display_name" placeholder="Maya Chen" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="bio">Bio (optional)</Label>
        <Textarea
          id="bio"
          name="bio"
          maxLength={280}
          placeholder="Comedy nights and small venue gigs."
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="city">City</Label>
        <Input id="city" name="city" value="Auckland" disabled readOnly />
        <p className="text-xs text-muted-foreground">
          THERE currently covers Auckland, New Zealand.
        </p>
      </div>
      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Setting up…" : "Enter THERE"}
      </Button>
    </form>
  );
}
