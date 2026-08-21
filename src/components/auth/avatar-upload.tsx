"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Camera, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const MAX_BYTES = 8 * 1024 * 1024; // 8MB

/**
 * A blank circle with a "+" badge is the prompt itself — no separate label
 * needed to tell people to add a photo. Uploads straight to the `avatars`
 * bucket and feeds the resulting public URL into a hidden `avatar_url`
 * field, so the surrounding form (onboarding today) doesn't need to change.
 */
export function AvatarUpload({
  name = "avatar_url",
  defaultValue,
}: {
  name?: string;
  defaultValue?: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(defaultValue ?? null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("That's not an image file.");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("That image's too big — max 8MB.");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Something went wrong — try logging in again.");
        return;
      }

      const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
      const path = `${user.id}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true });
      if (uploadError) {
        toast.error(uploadError.message);
        return;
      }

      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      setUrl(data.publicUrl);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <input type="hidden" name={name} value={url ?? ""} />
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />
      <div className="relative size-24 shrink-0">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="group size-24 overflow-hidden rounded-full border-2 border-dashed border-border bg-secondary transition-colors hover:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-60"
          aria-label={url ? "Change profile picture" : "Add a profile picture"}
        >
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-muted-foreground group-hover:text-brand">
              <Camera className="size-6" aria-hidden="true" />
            </span>
          )}
          {uploading && (
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-xs font-medium text-white">
              Uploading…
            </span>
          )}
        </button>
        <span className="pointer-events-none absolute right-0 bottom-0 flex size-7 items-center justify-center rounded-full border-2 border-background bg-brand text-brand-foreground">
          <Plus className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="text-xs text-muted-foreground">{url ? "Tap to change" : "Add a profile picture"}</p>
    </div>
  );
}
