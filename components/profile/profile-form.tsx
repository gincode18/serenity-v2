"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type Profile = {
  displayName: string | null;
  bio: string | null;
  interests: string[] | null;
  profilePictureUrl: string | null;
  isDiscoverable: boolean;
  sharedMoodData: boolean;
  sharedActivityData: boolean;
  sharedContextData: boolean;
};

export function ProfileForm({ initial, email }: { initial: Profile; email: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState<Profile>(initial);
  const [interestsText, setInterestsText] = useState((initial.interests ?? []).join(", "));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const interests = interestsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    startTransition(async () => {
      const res = await fetch("/api/user-profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: form.displayName?.trim() || null,
          bio: form.bio?.trim() || null,
          interests,
          profile_picture_url: form.profilePictureUrl || null,
          is_discoverable: form.isDiscoverable,
          shared_mood_data: form.sharedMoodData,
          shared_activity_data: form.sharedActivityData,
          shared_context_data: form.sharedContextData,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        toast.error("Couldn't save profile", { description: body?.error ?? "Try again." });
        return;
      }
      toast.success("Profile saved");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <Card className="border-emerald-100 dark:border-emerald-900/40">
        <CardHeader>
          <CardTitle className="font-heading text-emerald-800 dark:text-emerald-300">
            Profile
          </CardTitle>
          <CardDescription>How you show up to others if discovery is on.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email" className="text-emerald-700 dark:text-emerald-400">
              Email
            </Label>
            <Input id="email" value={email} disabled className="bg-muted" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="display-name" className="text-emerald-700 dark:text-emerald-400">
              Display name
            </Label>
            <Input
              id="display-name"
              value={form.displayName ?? ""}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              maxLength={80}
              placeholder="What should we call you?"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bio" className="text-emerald-700 dark:text-emerald-400">
              Bio
            </Label>
            <Textarea
              id="bio"
              value={form.bio ?? ""}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              maxLength={500}
              rows={3}
              placeholder="A line or two about you."
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="interests" className="text-emerald-700 dark:text-emerald-400">
              Interests
            </Label>
            <Input
              id="interests"
              value={interestsText}
              onChange={(e) => setInterestsText(e.target.value)}
              placeholder="hiking, journaling, reading…"
            />
            <p className="text-xs text-muted-foreground">Comma-separated.</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="picture" className="text-emerald-700 dark:text-emerald-400">
              Profile picture URL
            </Label>
            <Input
              id="picture"
              type="url"
              value={form.profilePictureUrl ?? ""}
              onChange={(e) => setForm({ ...form, profilePictureUrl: e.target.value })}
              placeholder="https://…"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-emerald-100 dark:border-emerald-900/40">
        <CardHeader>
          <CardTitle className="font-heading text-emerald-800 dark:text-emerald-300">
            Privacy & sharing
          </CardTitle>
          <CardDescription>Control what gets shared when discovery is on.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <ToggleRow
            label="Discoverable"
            description="Show me to others looking for connections"
            checked={form.isDiscoverable}
            onChange={(v) => setForm({ ...form, isDiscoverable: v })}
          />
          <ToggleRow
            label="Share mood data"
            description="Used for finding people with similar emotional patterns"
            checked={form.sharedMoodData}
            onChange={(v) => setForm({ ...form, sharedMoodData: v })}
          />
          <ToggleRow
            label="Share activity data"
            description="Used for finding people who enjoy similar wellness activities"
            checked={form.sharedActivityData}
            onChange={(v) => setForm({ ...form, sharedActivityData: v })}
          />
          <ToggleRow
            label="Share context data"
            description="Used for finding people with overlapping life context"
            checked={form.sharedContextData}
            onChange={(v) => setForm({ ...form, sharedContextData: v })}
          />
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={pending}
          className="bg-emerald-600 text-white hover:bg-emerald-700"
        >
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving…
            </>
          ) : (
            "Save changes"
          )}
        </Button>
      </div>
    </form>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-emerald-100 bg-emerald-50/30 p-3 dark:border-emerald-900/40 dark:bg-emerald-900/10">
      <div className="flex flex-col">
        <span className="text-sm font-medium text-emerald-800 dark:text-emerald-300">{label}</span>
        <span className="text-xs text-muted-foreground">{description}</span>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
