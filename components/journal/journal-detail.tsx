"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Music,
  Newspaper,
  RefreshCw,
  Star,
  Tag,
  Trash2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type JournalDetailData = {
  id: string;
  title: string | null;
  content: string;
  summary: string | null;
  moodTags: string[] | null;
  keywords: string[] | null;
  song: string | null;
  isProcessing: boolean;
  createdAt: Date | string | number;
  nearbyPlaces:
    | {
        places?: Array<{
          name: string;
          address?: string;
          rating?: number;
          user_ratings_total?: number;
          image_url?: string;
        }>;
      }
    | null;
  latestArticles:
    | {
        articles?: Array<{ link: string; title: string; snippet: string }>;
      }
    | null;
};

function moodEmoji(mood: string): string {
  const m = mood.toLowerCase();
  if (m.includes("happy") || m.includes("joy")) return "😊";
  if (m.includes("sad")) return "😔";
  if (m.includes("anxious") || m.includes("stress")) return "😰";
  if (m.includes("calm") || m.includes("peace")) return "😌";
  if (m.includes("angry")) return "😠";
  return "✨";
}

function youtubeId(url: string | null): string | null {
  if (!url) return null;
  const m = url.match(
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/,
  );
  return m ? m[1] : null;
}

const longDate = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
});

export function JournalDetail({ journal: initial }: { journal: JournalDetailData }) {
  const router = useRouter();
  const [journal, setJournal] = useState<JournalDetailData>(initial);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRefetching, setIsRefetching] = useState(false);

  const isProcessing = journal.isProcessing;

  // Auto-refresh while processing
  useEffect(() => {
    if (!isProcessing) return;
    const id = setInterval(async () => {
      const res = await fetch(`/api/journal/${journal.id}`);
      if (res.ok) setJournal(await res.json());
    }, 3000);
    return () => clearInterval(id);
  }, [isProcessing, journal.id]);

  async function refetch() {
    setIsRefetching(true);
    try {
      const res = await fetch(`/api/journal/${journal.id}`);
      if (res.ok) setJournal(await res.json());
    } finally {
      setIsRefetching(false);
    }
  }

  async function handleDelete() {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/journal/${journal.id}`, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        toast.error("Couldn't delete entry", {
          description: body?.error ?? "Try again in a moment.",
        });
        setIsDeleting(false);
        setShowDeleteDialog(false);
        return;
      }
      toast.success("Journal deleted");
      router.replace("/journal");
      router.refresh();
    } catch {
      toast.error("Unexpected error");
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  }

  const places = journal.nearbyPlaces?.places ?? [];
  const articles = journal.latestArticles?.articles ?? [];
  const videoId = youtubeId(journal.song);
  const primaryMood = journal.moodTags?.[0] ?? null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 sm:px-6"
    >
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          onClick={() => router.push("/journal")}
          className="text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 dark:text-emerald-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to journal
        </Button>
        <div className="flex gap-2">
          {isProcessing ? (
            <Button variant="outline" size="sm" onClick={refetch} disabled={isRefetching}>
              <RefreshCw className={`h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          ) : null}
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setShowDeleteDialog(true)}
            disabled={isDeleting}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {isProcessing ? (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center dark:border-emerald-800/40 dark:bg-emerald-900/20"
          >
            <RefreshCw className="h-8 w-8 animate-spin text-emerald-500" />
            <h3 className="font-medium text-emerald-700 dark:text-emerald-400">
              Your journal is being processed
            </h3>
            <p className="max-w-md text-sm text-muted-foreground">
              We're analysing your entry and adding AI insights. This page refreshes automatically.
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <Card className="overflow-hidden border-emerald-100 shadow-sm dark:border-emerald-900/40">
        <div className="border-b border-emerald-100 bg-emerald-50/70 p-5 dark:border-emerald-800/40 dark:bg-emerald-900/20">
          <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3 text-emerald-800 dark:text-emerald-300">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-800/40">
                <Calendar className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <span className="text-lg font-medium">
                {longDate.format(new Date(journal.createdAt))}
              </span>
              {isProcessing ? (
                <Badge variant="outline" className="gap-1 text-emerald-700">
                  <Clock className="h-3 w-3 animate-spin" />
                  Processing
                </Badge>
              ) : null}
            </div>
            {!isProcessing && primaryMood ? (
              <Badge
                variant="secondary"
                className="self-start bg-emerald-100 px-3 py-1.5 text-sm text-emerald-800 dark:bg-emerald-800/30 dark:text-emerald-300"
              >
                <span className="mr-1 text-base">{moodEmoji(primaryMood)}</span>
                {primaryMood}
              </Badge>
            ) : null}
          </div>

          {journal.title ? (
            <h1 className="font-heading text-2xl font-semibold text-emerald-900 dark:text-emerald-300">
              {journal.title}
            </h1>
          ) : null}

          {!isProcessing && journal.summary ? (
            <div className="mt-3 rounded-lg border border-emerald-100 bg-background/70 p-4 italic text-foreground/80 dark:border-emerald-800/40 dark:bg-emerald-900/40">
              {journal.summary}
            </div>
          ) : null}
        </div>

        <CardContent className="p-6">
          <p className="text-base leading-relaxed whitespace-pre-wrap text-foreground/90">
            {journal.content}
          </p>

          {!isProcessing && (journal.keywords?.length ?? 0) > 0 ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {journal.keywords!.map((k, i) => (
                <motion.span
                  key={k}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.05 }}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-sm text-foreground/80 dark:bg-emerald-900/30 dark:text-foreground/70"
                >
                  <Tag className="h-3 w-3 text-emerald-500" />
                  {k}
                </motion.span>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {!isProcessing && videoId ? (
        <SectionCard icon={<Music className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />} title="Suggested song">
          <div className="relative w-full overflow-hidden rounded-lg pb-[56.25%] shadow-sm">
            <iframe
              className="absolute inset-0 h-full w-full"
              src={`https://www.youtube.com/embed/${videoId}`}
              title="Suggested song"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </SectionCard>
      ) : null}

      {!isProcessing && places.length > 0 ? (
        <SectionCard icon={<MapPin className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />} title="Nearby places">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {places.map((place, index) => (
              <motion.div
                key={`${place.name}-${index}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="h-full overflow-hidden border-emerald-100 dark:border-emerald-900/40">
                  <div className="relative h-40 w-full">
                    {place.image_url ? (
                      <Image src={place.image_url} alt={place.name} fill sizes="33vw" className="object-cover" />
                    ) : (
                      <div className="h-full w-full bg-emerald-100/50 dark:bg-emerald-900/30" />
                    )}
                    {place.rating != null ? (
                      <div className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-emerald-100/80 px-2 py-1 text-xs font-medium text-emerald-800 backdrop-blur-sm">
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                        {place.rating.toFixed(1)}
                      </div>
                    ) : null}
                  </div>
                  <div className="p-3">
                    <h3 className="font-medium text-emerald-800 dark:text-emerald-300">{place.name}</h3>
                    {place.user_ratings_total ? (
                      <p className="text-xs text-muted-foreground">{place.user_ratings_total} reviews</p>
                    ) : null}
                    {place.address ? (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{place.address}</p>
                    ) : null}
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </SectionCard>
      ) : null}

      {!isProcessing && articles.length > 0 ? (
        <SectionCard icon={<Newspaper className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />} title="Latest articles">
          <div className="flex flex-col gap-3">
            {articles.map((article, i) => (
              <motion.a
                key={article.link}
                href={article.link}
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="block rounded-lg border border-emerald-100 bg-emerald-50/40 p-4 transition-colors hover:border-emerald-300 dark:border-emerald-900/40 dark:bg-emerald-900/10"
              >
                <p className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
                  {article.title}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{article.snippet}</p>
              </motion.a>
            ))}
          </div>
        </SectionCard>
      ) : null}

      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this entry?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. The journal and its embedding will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Deleting…
                </>
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

function SectionCard({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="overflow-hidden border-emerald-100 shadow-sm dark:border-emerald-900/40">
      <div className="border-b border-emerald-100 bg-emerald-50/70 p-5 dark:border-emerald-800/40 dark:bg-emerald-900/20">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-800/40">
            {icon}
          </div>
          <h2 className="font-heading text-lg font-semibold text-emerald-800 dark:text-emerald-300">
            {title}
          </h2>
        </div>
      </div>
      <CardContent className="p-6">{children}</CardContent>
    </Card>
  );
}
