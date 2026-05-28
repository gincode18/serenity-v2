import { notFound } from "next/navigation";

import { requireSession } from "@/lib/auth/dal";
import { getJournal } from "@/lib/db/queries/journals";
import { JournalDetail, type JournalDetailData } from "@/components/journal/journal-detail";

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
    <JournalDetail
      journal={{
        id: journal.id,
        title: journal.title,
        content: journal.content,
        summary: journal.summary,
        moodTags: journal.moodTags,
        keywords: journal.keywords,
        song: journal.song,
        isProcessing: journal.isProcessing,
        createdAt: createdAt.toISOString(),
        nearbyPlaces: journal.nearbyPlaces as JournalDetailData["nearbyPlaces"],
        latestArticles: journal.latestArticles as JournalDetailData["latestArticles"],
      }}
    />
  );
}
