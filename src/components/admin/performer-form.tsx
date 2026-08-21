"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createPerformerAction, updatePerformerAction } from "@/lib/actions/admin";
import type { Performer } from "@/lib/queries/performers";

export function PerformerForm({ performer }: { performer?: Performer }) {
  const action = performer ? updatePerformerAction : createPerformerAction;
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="space-y-4">
      {performer && <input type="hidden" name="id" value={performer.id} />}
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" defaultValue={performer?.name} required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Type</Label>
          <Select name="performer_type" defaultValue={performer?.performer_type ?? "individual"}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="individual">Individual</SelectItem>
              <SelectItem value="band">Band</SelectItem>
              <SelectItem value="comedian">Comedian</SelectItem>
              <SelectItem value="theatre_company">Theatre company</SelectItem>
              <SelectItem value="production">Production</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Category</Label>
          <Select name="primary_category" defaultValue={performer?.primary_category ?? "comedy"}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="comedy">Comedy</SelectItem>
              <SelectItem value="music">Music</SelectItem>
              <SelectItem value="theatre">Theatre</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="image_url">Image URL</Label>
        <Input id="image_url" name="image_url" type="url" defaultValue={performer?.image_url ?? ""} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="bio">Bio</Label>
        <Textarea id="bio" name="bio" rows={3} defaultValue={performer?.bio ?? ""} />
      </div>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state?.success && <p className="text-sm text-brand">Saved.</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : performer ? "Update performer" : "Create performer"}
      </Button>
    </form>
  );
}
