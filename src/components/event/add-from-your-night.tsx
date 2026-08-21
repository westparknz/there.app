"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AttendanceModal } from "@/components/event/attendance-modal";
import { createClient } from "@/lib/supabase/client";
import type { AttendanceRow } from "@/lib/queries/attendance";

const MAX_PHOTO_BYTES = 15 * 1024 * 1024; // 15MB
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100MB

/**
 * The lightweight contribution bar for a past event: Photo/Video upload
 * directly to Supabase Storage from the browser, Memory/Review both open
 * the same attendance form (they're fields on one row, not separate
 * records) so there's a single source of truth per person per event.
 */
export function AddFromYourNight({
  eventOccurrenceId,
  eventTitle,
  existing,
}: {
  eventOccurrenceId: string;
  eventTitle: string;
  existing: AttendanceRow | null;
}) {
  const router = useRouter();
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<"photo" | "video" | null>(null);
  const hasConfirmedAttendance = existing?.attended ?? false;

  function openPicker(ref: React.RefObject<HTMLInputElement | null>) {
    if (!hasConfirmedAttendance) {
      toast.error("Mark yourself I was THERE first, then add photos and videos from the night.");
      return;
    }
    ref.current?.click();
  }

  async function handleFile(file: File, type: "photo" | "video") {
    if (!hasConfirmedAttendance) return;
    const maxBytes = type === "photo" ? MAX_PHOTO_BYTES : MAX_VIDEO_BYTES;
    if (file.size > maxBytes) {
      toast.error(`That file's too big — max ${Math.round(maxBytes / 1024 / 1024)}MB.`);
      return;
    }

    setUploading(type);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Log in to add to this event.");
        return;
      }

      const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
      const path = `${user.id}/${eventOccurrenceId}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage.from("event-media").upload(path, file);
      if (uploadError) {
        toast.error(uploadError.message);
        return;
      }

      const { error: insertError } = await supabase.from("event_media").insert({
        event_occurrence_id: eventOccurrenceId,
        user_id: user.id,
        media_type: type,
        storage_path: path,
      });
      if (insertError) {
        toast.error(insertError.message);
        return;
      }

      toast.success(type === "photo" ? "Photo added to the night" : "Video added to the night");
      router.refresh();
    } finally {
      setUploading(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-full text-sm font-medium text-muted-foreground sm:w-auto">Add from your night</span>

      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file, "photo");
          e.target.value = "";
        }}
      />
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={uploading === "photo"}
        onClick={() => openPicker(photoInputRef)}
      >
        <Camera className="size-4" aria-hidden="true" />
        {uploading === "photo" ? "Uploading…" : "Photo"}
      </Button>

      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file, "video");
          e.target.value = "";
        }}
      />
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={uploading === "video"}
        onClick={() => openPicker(videoInputRef)}
      >
        <Video className="size-4" aria-hidden="true" />
        {uploading === "video" ? "Uploading…" : "Video"}
      </Button>

      <AttendanceModal
        eventOccurrenceId={eventOccurrenceId}
        eventTitle={eventTitle}
        existing={existing}
        triggerLabel="Memory"
        triggerVariant="secondary"
        triggerClassName="h-8 rounded-full px-4 text-xs"
      />

      <AttendanceModal
        eventOccurrenceId={eventOccurrenceId}
        eventTitle={eventTitle}
        existing={existing}
        triggerLabel="Review"
        triggerVariant="secondary"
        triggerClassName="h-8 rounded-full px-4 text-xs"
      />
    </div>
  );
}
