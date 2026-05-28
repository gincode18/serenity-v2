"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Save, MapPin, RefreshCw, ExternalLink, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type LocationData = {
  latitude: number;
  longitude: number;
  accuracy?: number;
  placeName?: string;
};

export function JournalWrite() {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [entry, setEntry] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [journalId, setJournalId] = useState<string | null>(null);
  const [journalReady, setJournalReady] = useState(false);
  const [useLocation, setUseLocation] = useState(false);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  const isProcessing = Boolean(journalId) && !journalReady;

  // Geolocation
  useEffect(() => {
    if (!useLocation || location || locationError) return;
    if (!navigator.geolocation) {
      setLocationError("Geolocation isn't supported in this browser.");
      return;
    }
    setIsGettingLocation(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const data: LocationData = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&zoom=18&addressdetails=1`,
            { headers: { "Accept-Language": "en" } },
          );
          const body = await res.json();
          if (body?.display_name) data.placeName = body.display_name;
        } catch {
          // Coordinates alone are fine.
        }
        setLocation(data);
        setIsGettingLocation(false);
      },
      (err) => {
        setLocationError(
          err.code === 1
            ? "Allow location access to use this feature."
            : "Couldn't get your location.",
        );
        setIsGettingLocation(false);
        setUseLocation(false);
      },
    );
  }, [useLocation, location, locationError]);

  // Poll journal processing state
  useEffect(() => {
    if (!journalId || journalReady) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/journal/${journalId}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!data.isProcessing) {
          setJournalReady(true);
          toast.success("Journal ready", {
            description: "AI insights have been added to your entry.",
          });
        }
      } catch {
        // ignore, will retry
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [journalId, journalReady]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!entry.trim() || !title.trim()) {
      toast.error("Title and entry are required.");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content: entry,
          location: useLocation ? location : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Failed to save");
      setJournalId(data.id);
      setJournalReady(false);
      toast("Journal saved", {
        description: "We're analysing your entry in the background.",
      });
      setEntry("");
      setTitle("");
      setLocation(null);
      setUseLocation(false);
      startTransition(() => router.refresh());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function reset() {
    setJournalId(null);
    setJournalReady(false);
  }

  async function refresh() {
    if (!journalId) return;
    const res = await fetch(`/api/journal/${journalId}`);
    if (!res.ok) return;
    const data = await res.json();
    if (!data.isProcessing) setJournalReady(true);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-xl border border-emerald-100 bg-white p-6 shadow-sm dark:border-emerald-900/40 dark:bg-black sm:p-8"
    >
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
            <Pencil className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h2 className="font-heading text-xl font-medium text-emerald-800 dark:text-emerald-400">
            Daily journal
          </h2>
        </div>
        {isProcessing ? (
          <Button variant="outline" size="sm" onClick={refresh}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        ) : null}
      </div>

      {isProcessing || journalReady ? (
        <div className="space-y-6 py-4">
          <AnimatePresence>
            {!journalReady ? (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center dark:border-emerald-800/40 dark:bg-emerald-900/20"
              >
                <Sparkles className="h-8 w-8 animate-pulse text-emerald-500" />
                <h3 className="font-medium text-emerald-700 dark:text-emerald-400">
                  Your journal is being processed
                </h3>
                <p className="max-w-md text-sm text-muted-foreground">
                  We're analysing your entry and adding AI insights. This usually takes a few seconds.
                </p>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex flex-col gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800/40 dark:bg-emerald-900/20 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="text-emerald-800 dark:text-emerald-300">
                  Your journal is ready to view.
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={reset}>
                    Write another
                  </Button>
                  <Button onClick={() => journalId && router.push(`/journal/${journalId}`)}>
                    View
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="title" className="text-emerald-700 dark:text-emerald-400">
              Title
            </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your entry a title…"
              maxLength={200}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="entry" className="text-emerald-700 dark:text-emerald-400">
              Write your thoughts
            </Label>
            <Textarea
              id="entry"
              value={entry}
              onChange={(e) => setEntry(e.target.value)}
              placeholder="What's on your mind today?"
              rows={10}
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <Switch
                id="use-location"
                checked={useLocation}
                onCheckedChange={setUseLocation}
                disabled={isGettingLocation}
              />
              <Label htmlFor="use-location" className="flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4 text-emerald-500" />
                Include my location
              </Label>
            </div>
            {useLocation ? (
              <p className="ml-12 text-xs text-muted-foreground">
                {isGettingLocation ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                    Getting your location…
                  </span>
                ) : location ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {location.placeName ??
                      `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`}
                  </span>
                ) : locationError ? (
                  <span className="text-destructive">{locationError}</span>
                ) : null}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting || !entry.trim() || !title.trim()}
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Saving…
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save entry
              </>
            )}
          </Button>
        </form>
      )}
    </motion.div>
  );
}
