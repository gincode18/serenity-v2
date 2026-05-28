"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type ContextEntry = {
  id: string;
  entityName: string;
  entityType: string;
  information: Record<string, unknown> | null;
  updatedAt: Date | string | number;
};

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});

const ENTITY_TYPES = ["person", "place", "event", "preference", "goal", "topic"];

export function ContextEntries({ entries }: { entries: ContextEntry[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<ContextEntry | null>(null);
  const [creating, setCreating] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleDelete(id: string) {
    if (!confirm("Delete this context entry?")) return;
    startTransition(async () => {
      const res = await fetch(`/api/user-context/${id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Couldn't delete");
        return;
      }
      toast.success("Deleted");
      router.refresh();
    });
  }

  return (
    <Card className="border-emerald-100 dark:border-emerald-900/40">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <CardTitle className="font-heading text-emerald-800 dark:text-emerald-300">
            Memory
          </CardTitle>
          <CardDescription>
            Facts you want the assistant to remember about you (people, places, goals).
          </CardDescription>
        </div>
        <Button
          size="sm"
          onClick={() => setCreating(true)}
          className="bg-emerald-600 text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Add
        </Button>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <p className="rounded-lg border border-dashed border-emerald-200 bg-emerald-50/30 p-6 text-center text-sm text-muted-foreground dark:border-emerald-800/40 dark:bg-emerald-900/10">
            No entries yet. Add things like &quot;sister Lisa lives in NYC&quot; or
            &quot;I&apos;m training for a half marathon&quot; — the assistant will use them naturally.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {entries.map((e) => {
              const notes = typeof e.information?.notes === "string" ? e.information.notes : null;
              return (
                <li
                  key={e.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-emerald-100 bg-emerald-50/30 p-3 dark:border-emerald-900/40 dark:bg-emerald-900/10"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-emerald-900 dark:text-emerald-200">
                        {e.entityName}
                      </span>
                      <Badge variant="muted">{e.entityType}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {dateFormatter.format(new Date(e.updatedAt))}
                      </span>
                    </div>
                    {notes ? <p className="text-sm text-muted-foreground">{notes}</p> : null}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setEditing(e)}
                      aria-label="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleDelete(e.id)}
                      disabled={pending}
                      aria-label="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>

      <EntryDialog
        open={creating}
        onOpenChange={(v) => setCreating(v)}
        initial={null}
      />
      <EntryDialog
        open={Boolean(editing)}
        onOpenChange={(v) => !v && setEditing(null)}
        initial={editing}
      />
    </Card>
  );
}

function EntryDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial: ContextEntry | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [entityName, setEntityName] = useState(initial?.entityName ?? "");
  const [entityType, setEntityType] = useState(initial?.entityType ?? "person");
  const [notes, setNotes] = useState(
    typeof initial?.information?.notes === "string" ? initial.information.notes : "",
  );

  // Reset state when dialog reopens with new initial
  if (open && initial && initial.id !== undefined && entityName === "" && entityType === "person") {
    setEntityName(initial.entityName);
    setEntityType(initial.entityType);
    setNotes(typeof initial.information?.notes === "string" ? initial.information.notes : "");
  }

  function handleSave() {
    if (!entityName.trim()) {
      toast.error("Name is required");
      return;
    }
    startTransition(async () => {
      const url = initial ? `/api/user-context/${initial.id}` : "/api/user-context";
      const method = initial ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity_name: entityName.trim(),
          entity_type: entityType.trim(),
          notes: notes.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        toast.error("Couldn't save", { description: body?.error ?? "Try again" });
        return;
      }
      toast.success(initial ? "Updated" : "Saved");
      onOpenChange(false);
      // Reset for next open
      setEntityName("");
      setEntityType("person");
      setNotes("");
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initial ? "Edit entry" : "Add memory entry"}</DialogTitle>
          <DialogDescription>
            Something you want the assistant to remember about you or your life.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 py-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name" className="text-emerald-700 dark:text-emerald-400">
              Name
            </Label>
            <Input
              id="name"
              value={entityName}
              onChange={(e) => setEntityName(e.target.value)}
              placeholder="e.g. Lisa, marathon training, my apartment"
              maxLength={200}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="type" className="text-emerald-700 dark:text-emerald-400">
              Type
            </Label>
            <select
              id="type"
              value={entityType}
              onChange={(e) => setEntityType(e.target.value)}
              className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm shadow-xs"
            >
              {ENTITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="notes" className="text-emerald-700 dark:text-emerald-400">
              Notes
            </Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              placeholder="Anything useful…"
              maxLength={2000}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={pending || !entityName.trim()}
            className="bg-emerald-600 text-white hover:bg-emerald-700"
          >
            {pending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving…
              </>
            ) : (
              "Save"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
