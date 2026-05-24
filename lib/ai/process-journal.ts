import "server-only";
import {
  generateJournalEmbedding,
  generateKeywords,
  generateMoodTags,
  generateSummary,
  generateTags,
} from "./gemini";
import { getJournal, setJournalEmbedding, updateJournalProcessed } from "../db/queries/journals";

// Local Gemini-only fallback when no Flask service is configured.
// Fire-and-forget; safe in a long-running Node process (Pi deployment).
export async function processJournalLocally(journalId: string, userId: string): Promise<void> {
  const journal = await getJournal(journalId, userId);
  if (!journal) return;

  const content = journal.content;
  const [summary, moodTags, keywords, suggestedTags] = await Promise.all([
    safe(() => generateSummary(content), `summary failed for ${journalId}`),
    safe(() => generateMoodTags(content), `moodTags failed for ${journalId}`),
    safe(() => generateKeywords(content), `keywords failed for ${journalId}`),
    safe(() => generateTags(content), `tags failed for ${journalId}`),
  ]);

  const sentences = content
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  await updateJournalProcessed(journalId, {
    summary: summary ?? null,
    moodTags: moodTags ?? null,
    keywords: keywords ?? null,
    sentences,
    tags: (journal.tags && journal.tags.length > 0 ? journal.tags : suggestedTags) ?? null,
  });

  try {
    const embedding = await generateJournalEmbedding({
      title: journal.title,
      content,
      summary,
      moodTags: moodTags ?? [],
      keywords: keywords ?? [],
      tags: suggestedTags ?? [],
      song: journal.song,
    });
    setJournalEmbedding(journalId, embedding);
  } catch (err) {
    console.error(`[journal ${journalId}] embedding generation failed`, err);
  }
}

async function safe<T>(fn: () => Promise<T>, label: string): Promise<T | null> {
  try {
    return await fn();
  } catch (err) {
    console.error(`[process-journal] ${label}:`, err);
    return null;
  }
}
