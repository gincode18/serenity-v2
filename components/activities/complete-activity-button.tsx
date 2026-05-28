"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export function CompleteActivityButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const res = await fetch(`/api/user-activities/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "completed",
          completed_at: new Date().toISOString(),
        }),
      });
      if (!res.ok) {
        toast.error("Couldn't mark complete");
        return;
      }
      toast.success("Nice work — activity complete");
      router.refresh();
    });
  }

  return (
    <Button size="sm" disabled={pending} onClick={handleClick} className="bg-emerald-600 hover:bg-emerald-700 text-white">
      {pending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Saving…
        </>
      ) : (
        <>
          <Check className="h-4 w-4" />
          Complete
        </>
      )}
    </Button>
  );
}
