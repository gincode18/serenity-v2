import "server-only";

const IRRELEVANT_KEYWORDS = new Set([
  "today",
  "yesterday",
  "tomorrow",
  "morning",
  "evening",
  "night",
  "moment",
]);

export type RelatedArticle = {
  title: string;
  link: string;
  snippet: string;
};

/**
 * Fetch articles related to a journal entry via Google Custom Search.
 * Returns up to `limit` articles, ranked by the search engine's relevance.
 *
 * Skipped silently when GOOGLE_CSE_* env vars aren't configured.
 *
 * NOTE: we don't currently rerank with embeddings (the old Flask code did this
 * via Sentence-Transformers). CSE's native ranking is already good, and our
 * Gemini embedding budget is better spent on journal similarity.
 */
export async function fetchLatestArticles(opts: {
  keywords: string[];
  limit?: number;
}): Promise<RelatedArticle[]> {
  const apiKey = process.env.GOOGLE_CSE_API_KEY;
  const cseId = process.env.GOOGLE_CSE_ID;
  if (!apiKey || !cseId) return [];

  const refined = opts.keywords
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k.length >= 3 && !IRRELEVANT_KEYWORDS.has(k));
  if (refined.length === 0) return [];

  const limit = opts.limit ?? 5;
  const query = refined.slice(0, 6).join(" ");
  const url = `https://www.googleapis.com/customsearch/v1?q=${encodeURIComponent(query)}&cx=${cseId}&num=${Math.min(10, limit * 2)}&key=${apiKey}`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      console.error(`[articles] HTTP ${res.status}`);
      return [];
    }
    const body = (await res.json()) as {
      items?: Array<{ title?: string; link?: string; snippet?: string }>;
    };
    return (body.items ?? [])
      .filter((it) => typeof it.link === "string" && typeof it.title === "string")
      .slice(0, limit)
      .map((it) => ({
        title: it.title ?? "",
        link: it.link ?? "",
        snippet: it.snippet ?? "",
      }));
  } catch (err) {
    console.error("[articles] fetch failed", err);
    return [];
  }
}
