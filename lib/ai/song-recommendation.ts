import "server-only";
import { liteModel } from "./gemini";
import type { Mood } from "./mood-vocab";
import { searchYouTubeMusic } from "./youtube";
import { fallbackSongForMood } from "./song-fallback";

/**
 * Pick a YouTube song URL appropriate for a journal entry.
 *
 * Strategy (Phase D — "hybrid"):
 *   1. Ask gemini-2.5-flash-lite for a short, targeted YouTube music query
 *      that fits the dominant mood + content snippet. Cheap call.
 *   2. Hit YouTube Data API; pick top result.
 *   3. Fall back to a curated mood→URL map if either step is unavailable.
 */
export async function recommendSong(opts: {
  moods: Mood[];
  contentSnippet: string;
}): Promise<string> {
  const dominantMood = opts.moods[0] ?? null;

  const query = await refineSongQuery(opts).catch((err) => {
    console.error("[song] query refinement failed", err);
    return null;
  });

  if (query) {
    const hit = await searchYouTubeMusic(query);
    if (hit) return hit.url;
  }

  return fallbackSongForMood(dominantMood);
}

async function refineSongQuery(opts: {
  moods: Mood[];
  contentSnippet: string;
}): Promise<string | null> {
  if (opts.moods.length === 0) return null;

  // Trim the journal snippet — flash-lite is cheap but we don't need 5k tokens
  // to write a 6-word query.
  const snippet = opts.contentSnippet.slice(0, 600);
  const prompt = `You are helping pick a calming or fitting YouTube music video for someone's journal entry. Their dominant moods today are: ${opts.moods.join(", ")}.

Journal snippet: """${snippet}"""

Write ONE short YouTube search query (4-8 words, no quotes, no punctuation) that would surface music matching their mood. Lean toward calming/instrumental for negative moods, energetic for excited/joyful. Prefer concrete vibes ("rainy night lo-fi", "morning piano focus") over abstract feelings.

Output ONLY the query string. No quotes, no preamble, no markdown.`;

  const res = await liteModel().generateContent(prompt);
  const text = (await res.response).text().trim();
  // Strip surrounding quotes if Gemini added them anyway.
  const cleaned = text.replace(/^["'`]+|["'`]+$/g, "").replace(/\s+/g, " ").trim();
  return cleaned.length > 0 && cleaned.length < 200 ? cleaned : null;
}
