import Link from "next/link";
import { notFound } from "next/navigation";

import { requireSession } from "@/lib/auth/dal";
import { getJournal } from "@/lib/db/queries/journals";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { JournalDeleteButton } from "@/components/journal/journal-delete-button";

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export default async function JournalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const journal = await getJournal(id, session.userId);
  if (!journal) notFound();

  const createdAt =
    journal.createdAt instanceof Date
      ? journal.createdAt
      : new Date(journal.createdAt as unknown as number);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <Button asChild variant="ghost" size="sm">
          <Link href="/journal">← Back to journal</Link>
        </Button>
        <JournalDeleteButton id={journal.id} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{journal.title ?? "Untitled entry"}</CardTitle>
          <CardDescription>{dateFormatter.format(createdAt)}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {journal.isProcessing ? (
            <Badge variant="muted">Still processing — AI insights will appear shortly.</Badge>
          ) : null}

          <p className="whitespace-pre-wrap text-sm leading-relaxed">{journal.content}</p>

          {journal.summary ? (
            <section className="flex flex-col gap-1">
              <h3 className="text-sm font-medium text-muted-foreground">Summary</h3>
              <p className="text-sm">{journal.summary}</p>
            </section>
          ) : null}

          {(journal.moodTags?.length ?? 0) > 0 ? (
            <section className="flex flex-col gap-1">
              <h3 className="text-sm font-medium text-muted-foreground">Mood</h3>
              <div className="flex flex-wrap gap-1">
                {journal.moodTags!.map((t) => (
                  <Badge key={t} variant="secondary">
                    {t}
                  </Badge>
                ))}
              </div>
            </section>
          ) : null}

          {(journal.keywords?.length ?? 0) > 0 ? (
            <section className="flex flex-col gap-1">
              <h3 className="text-sm font-medium text-muted-foreground">Keywords</h3>
              <div className="flex flex-wrap gap-1">
                {journal.keywords!.map((k) => (
                  <Badge key={k} variant="outline">
                    {k}
                  </Badge>
                ))}
              </div>
            </section>
          ) : null}

          {(journal.tags?.length ?? 0) > 0 ? (
            <section className="flex flex-col gap-1">
              <h3 className="text-sm font-medium text-muted-foreground">Tags</h3>
              <div className="flex flex-wrap gap-1">
                {journal.tags!.map((t) => (
                  <Badge key={t} variant="muted">
                    {t}
                  </Badge>
                ))}
              </div>
            </section>
          ) : null}
        </CardContent>
      </Card>
    </main>
  );
}
