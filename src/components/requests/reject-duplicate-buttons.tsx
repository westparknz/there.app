"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { markDuplicateRequestAction, rejectRequestAction } from "@/lib/actions/requests";

export function RejectDuplicateButtons({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run(action: typeof rejectRequestAction, successMessage: string) {
    const formData = new FormData();
    formData.set("request_id", requestId);
    startTransition(async () => {
      const result = await action(undefined, formData);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success(successMessage);
      router.push("/admin/requests");
    });
  }

  return (
    <div className="flex gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={() => run(markDuplicateRequestAction, "Marked as duplicate")}
      >
        Mark duplicate
      </Button>
      <Button
        type="button"
        variant="outline"
        className="text-destructive hover:text-destructive"
        disabled={pending}
        onClick={() => run(rejectRequestAction, "Request rejected")}
      >
        Reject
      </Button>
    </div>
  );
}
