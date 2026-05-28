import { requireSession } from "@/lib/auth/dal";
import { getUserProfile } from "@/lib/db/queries/user-profile";
import { listUserContext } from "@/lib/db/queries/user-context";
import { ProfileForm } from "@/components/profile/profile-form";
import { ContextEntries } from "@/components/profile/context-entries";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await requireSession();
  const [profile, contexts] = await Promise.all([
    getUserProfile(session.userId),
    listUserContext(session.userId),
  ]);

  const initial = {
    displayName: profile?.displayName ?? null,
    bio: profile?.bio ?? null,
    interests: profile?.interests ?? null,
    profilePictureUrl: profile?.profilePictureUrl ?? null,
    isDiscoverable: profile?.isDiscoverable ?? true,
    sharedMoodData: profile?.sharedMoodData ?? true,
    sharedActivityData: profile?.sharedActivityData ?? true,
    sharedContextData: profile?.sharedContextData ?? true,
  };

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl text-emerald-800 dark:text-emerald-400">Profile</h1>
        <p className="text-sm text-muted-foreground">
          Your identity, privacy preferences, and the things you want the assistant to remember.
        </p>
      </header>

      <ProfileForm initial={initial} email={session.email} />

      <ContextEntries
        entries={contexts.map((c) => ({
          id: c.id,
          entityName: c.entityName,
          entityType: c.entityType,
          information: c.information as Record<string, unknown> | null,
          updatedAt:
            c.updatedAt instanceof Date
              ? c.updatedAt
              : new Date(c.updatedAt as unknown as number),
        }))}
      />
    </main>
  );
}
