import { requireSession } from "@/lib/auth/dal";
import { listJournalsForUser } from "@/lib/db/queries/journals";
import { JournalWrite } from "@/components/journal/journal-write";
import { JournalList } from "@/components/journal/journal-list";

export const dynamic = "force-dynamic";

export default async function JournalPage() {
  const session = await requireSession();
  const journals = await listJournalsForUser(session.userId);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl text-emerald-800 dark:text-emerald-400">Journal</h1>
        <p className="text-sm text-muted-foreground">
          Capture today's thoughts. AI insights are added automatically.
        </p>
      </header>

      <section>
        <JournalWrite />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-emerald-700/80 dark:text-emerald-400/80">
          History
        </h2>
        <JournalList
          journals={journals.map((j) => ({
            ...j,
            createdAt:
              j.createdAt instanceof Date
                ? j.createdAt
                : new Date(j.createdAt as unknown as number),
          }))}
        />
      </section>
    </main>
  );
}
