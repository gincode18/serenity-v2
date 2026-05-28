"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Calendar, ChevronRight, Clock, Tag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

type JournalListItem = {
  id: string;
  title: string | null;
  content: string;
  summary: string | null;
  moodTags: string[] | null;
  keywords: string[] | null;
  isProcessing: boolean;
  createdAt: Date | string | number;
};

function moodEmoji(mood: string): string {
  const m = mood.toLowerCase();
  if (m.includes("happy") || m.includes("joy")) return "😊";
  if (m.includes("sad") || m.includes("down")) return "😔";
  if (m.includes("anxious") || m.includes("stress")) return "😰";
  if (m.includes("calm") || m.includes("peace") || m.includes("relax")) return "😌";
  if (m.includes("angry")) return "😠";
  if (m.includes("surprise")) return "😲";
  if (m.includes("love")) return "❤️";
  if (m.includes("proud") || m.includes("accomplish")) return "🏆";
  return "✨";
}

function formatDate(d: Date | string | number): string {
  const date = new Date(d);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return `Today at ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return `Yesterday at ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  }
  const weekAgo = new Date(now);
  weekAgo.setDate(now.getDate() - 7);
  if (date > weekAgo) {
    return date.toLocaleDateString("en-US", { weekday: "long" });
  }
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function JournalList({ journals }: { journals: JournalListItem[] }) {
  if (journals.length === 0) {
    return (
      <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-10 text-center dark:border-emerald-800/40 dark:bg-emerald-900/10">
        <Calendar className="mx-auto mb-3 h-12 w-12 text-emerald-400/60 dark:text-emerald-600" />
        <h3 className="font-medium text-emerald-700 dark:text-emerald-400">No entries yet</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Start documenting your thoughts above.
        </p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {journals.map((j, index) => (
        <motion.li
          key={j.id}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.04, duration: 0.4 }}
        >
          <Link href={`/journal/${j.id}`} className="group block">
            <Card className="border-emerald-100 transition-all hover:border-emerald-300 hover:shadow-sm dark:border-emerald-900/40 dark:hover:border-emerald-700/60">
              <div className="flex items-start gap-3 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xl select-none dark:bg-emerald-900/30">
                  {moodEmoji(j.moodTags?.[0] ?? "")}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5 text-emerald-500" />
                      {formatDate(j.createdAt)}
                    </div>
                    <div className="flex items-center gap-2">
                      {j.isProcessing ? (
                        <Badge variant="outline" className="gap-1 text-emerald-600">
                          <Clock className="h-3 w-3 animate-spin" />
                          Processing
                        </Badge>
                      ) : (
                        (j.moodTags ?? []).slice(0, 2).map((tag) => (
                          <Badge
                            key={tag}
                            variant="secondary"
                            className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                          >
                            {tag}
                          </Badge>
                        ))
                      )}
                      <ChevronRight className="h-4 w-4 text-emerald-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-600 dark:text-emerald-700 dark:group-hover:text-emerald-400" />
                    </div>
                  </div>
                  {j.title ? (
                    <h3 className="mt-1 truncate font-medium text-emerald-800 dark:text-emerald-300">
                      {j.title}
                    </h3>
                  ) : null}
                  <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                    {j.summary ?? j.content}
                  </p>
                  {(j.keywords?.length ?? 0) > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                      {j.keywords!.slice(0, 4).map((k) => (
                        <span
                          key={k}
                          className="inline-flex items-center gap-1 text-xs text-muted-foreground"
                        >
                          <Tag className="h-3 w-3 text-emerald-500" />
                          {k}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            </Card>
          </Link>
        </motion.li>
      ))}
    </ul>
  );
}
