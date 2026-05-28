import "server-only";
import {
  generateJournalEmbedding,
  generateKeywords,
  generateMoodTags,
  generateSummary,
  generateTags,
} from "./gemini";
import { fetchLatestArticles, type RelatedArticle } from "./articles";
import { fetchNearbyPlaces, type NearbyPlace } from "./places";
import { recommendSong } from "./song-recommendation";
import { getJournal, setJournalEmbedding, updateJournalProcessed } from "../db/queries/journals";

// Local Gemini-driven journal processor. Replaces the old Flask backend.
// Fire-and-forget; safe in a long-running Node process (Pi deployment).
export async function processJournalLocally(journalId: string, userId: string): Promise<void> {
  const journal = await getJournal(journalId, userId);
  if (!journal) return;

  const content = journal.content;
  const location = parseLocation(journal.location);

  // Step 1: AI-derived text fields, in parallel.
  const [summary, moodTags, keywords, suggestedTags] = await Promise.all([
    safe(() => generateSummary(content), `summary failed for ${journalId}`),
    safe(() => generateMoodTags(content), `moodTags failed for ${journalId}`),
    safe(() => generateKeywords(content), `keywords failed for ${journalId}`),
    safe(() => generateTags(content), `tags failed for ${journalId}`),
  ]);

  // Step 2: enrichment that depends on Step 1 (mood for song, keywords for places/articles).
  const [song, places, articles] = await Promise.all([
    safe(
      () =>
        recommendSong({
          moods: moodTags ?? [],
          contentSnippet: content,
        }),
      `song recommendation failed for ${journalId}`,
    ),
    safe(
      () =>
        fetchNearbyPlaces({
          keywords: keywords ?? [],
          location: location?.placeName ?? location?.coords ?? null,
        }),
      `places fetch failed for ${journalId}`,
    ) as Promise<NearbyPlace[] | null>,
    safe(
      () => fetchLatestArticles({ keywords: keywords ?? [] }),
      `articles fetch failed for ${journalId}`,
    ) as Promise<RelatedArticle[] | null>,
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
    song: song ?? journal.song,
    nearbyPlaces: places && places.length > 0 ? { places } : null,
    latestArticles: articles && articles.length > 0 ? { articles } : null,
  });

  // Step 3: vector embedding for journal similarity (used by chat + connections).
  try {
    const embedding = await generateJournalEmbedding({
      title: journal.title,
      content,
      summary,
      moodTags: moodTags ?? [],
      keywords: keywords ?? [],
      tags: suggestedTags ?? [],
      song: song ?? journal.song,
    });
    setJournalEmbedding(journalId, embedding);
  } catch (err) {
    console.error(`[journal ${journalId}] embedding generation failed`, err);
  }
}

function parseLocation(raw: string | null): { placeName?: string; coords?: string } | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as {
      latitude?: number;
      longitude?: number;
      placeName?: string;
    };
    if (parsed.placeName) return { placeName: parsed.placeName };
    if (typeof parsed.latitude === "number" && typeof parsed.longitude === "number") {
      return { coords: `${parsed.latitude},${parsed.longitude}` };
    }
    return null;
  } catch {
    // Plain string (legacy data)
    return { placeName: raw };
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
