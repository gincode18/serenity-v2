"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PlayIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export function PlanActivityButton({
  activityId,
  label = "Plan it",
}: {
  activityId: string;
  label?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const res = await fetch("/api/user-activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activity_id: activityId,
          status: "planned",
          planned_at: new Date().toISOString(),
        }),
      });
      if (!res.ok) {
        toast.error("Couldn't plan activity");
        return;
      }
      toast.success("Added to your plan");
      router.refresh();
    });
  }

  return (
    <Button
      onClick={handleClick}
      disabled={pending}
      className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
    >
      {pending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Planning…
        </>
      ) : (
        <>
          <PlayIcon className="h-4 w-4" />
          {label}
        </>
      )}
    </Button>
  );
}
