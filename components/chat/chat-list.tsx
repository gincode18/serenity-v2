"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { MessageSquare, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ChatListItem = {
  id: string;
  title: string | null;
  updatedAt: Date | string | number;
  lastMessage: string | null;
  messageCount: number;
};

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});

export function ChatList({
  chats,
  activeId,
  onSelect,
}: {
  chats: ChatListItem[];
  activeId?: string;
  onSelect?: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function handleDelete(e: React.MouseEvent, id: string) {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("Delete this chat? This cannot be undone.")) return;
    startTransition(async () => {
      const res = await fetch(`/api/chat/${id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Couldn't delete chat");
        return;
      }
      toast.success("Chat deleted");
      if (id === activeId) {
        router.replace("/chat");
      }
      router.refresh();
    });
  }

  return (
    <div className="flex h-full flex-col gap-2">
      <Button
        asChild
        className="bg-emerald-600 text-white hover:bg-emerald-700"
        onClick={onSelect}
      >
        <Link href="/chat">
          <Plus className="h-4 w-4" />
          New chat
        </Link>
      </Button>

      {chats.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-emerald-200 bg-emerald-50/40 p-6 text-center dark:border-emerald-800/40 dark:bg-emerald-900/10">
          <MessageSquare className="h-8 w-8 text-emerald-400/70" />
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
            No chats yet
          </p>
          <p className="text-xs text-muted-foreground">
            Start a conversation to see it here.
          </p>
        </div>
      ) : (
        <ul className="flex flex-1 flex-col gap-1 overflow-y-auto">
          {chats.map((c) => {
            const active = c.id === activeId;
            return (
              <li key={c.id}>
                <Link
                  href={`/chat/${c.id}`}
                  onClick={onSelect}
                  className={cn(
                    "group flex flex-col gap-0.5 rounded-lg border px-3 py-2 transition-colors",
                    active
                      ? "border-emerald-300 bg-emerald-100 dark:border-emerald-700/60 dark:bg-emerald-900/30"
                      : "border-transparent hover:bg-emerald-50 dark:hover:bg-emerald-900/20",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "truncate text-sm font-medium",
                        active
                          ? "text-emerald-900 dark:text-emerald-200"
                          : "text-foreground",
                      )}
                    >
                      {c.title ?? "Untitled chat"}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, c.id)}
                      disabled={pending}
                      className="opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                      aria-label="Delete chat"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="line-clamp-1 text-xs text-muted-foreground">
                    {c.lastMessage ?? "No messages yet"}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {dateFormatter.format(new Date(c.updatedAt))} · {c.messageCount} message
                    {c.messageCount === 1 ? "" : "s"}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
