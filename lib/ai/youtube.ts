import "server-only";

const YT_API_KEY = process.env.YOUTUBE_API_KEY;
const SEARCH_URL = "https://www.googleapis.com/youtube/v3/search";

export type YouTubeMusicHit = {
  videoId: string;
  title: string;
  channelTitle: string;
  url: string;
};

/**
 * Search YouTube Music for the given query string.
 * Returns the top result or null if the API isn't configured / nothing matches.
 *
 * categoryId 10 = Music. Costs 100 quota units per call (10k/day free tier).
 */
export async function searchYouTubeMusic(query: string): Promise<YouTubeMusicHit | null> {
  if (!YT_API_KEY) return null;
  if (!query.trim()) return null;

  const params = new URLSearchParams({
    part: "snippet",
    type: "video",
    videoCategoryId: "10",
    maxResults: "5",
    q: query,
    key: YT_API_KEY,
  });

  try {
    const res = await fetch(`${SEARCH_URL}?${params}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error(`[youtube] HTTP ${res.status}: ${await res.text().catch(() => "")}`);
      return null;
    }
    const body = (await res.json()) as {
      items?: Array<{
        id?: { videoId?: string };
        snippet?: { title?: string; channelTitle?: string };
      }>;
    };
    const items = body.items ?? [];
    // Filter to results that actually have a videoId (YouTube sometimes returns playlist items).
    const first = items.find((it) => typeof it.id?.videoId === "string");
    if (!first?.id?.videoId) return null;
    return {
      videoId: first.id.videoId,
      title: first.snippet?.title ?? "",
      channelTitle: first.snippet?.channelTitle ?? "",
      url: `https://www.youtube.com/watch?v=${first.id.videoId}`,
    };
  } catch (err) {
    console.error("[youtube] search failed", err);
    return null;
  }
}
