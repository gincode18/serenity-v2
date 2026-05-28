import "server-only";

// Mirrors the old Flask `place_type_mapping`: keyword → Google Places type.
// When a keyword matches one of the buckets, we pass the *type* to the API
// instead of the raw keyword for better results.
const KEYWORD_TO_PLACE_TYPE: Array<{ type: string; words: string[] }> = [
  { type: "museum", words: ["museum", "exhibit", "gallery", "art", "history"] },
  {
    type: "restaurant",
    words: ["food", "cuisine", "restaurant", "dining", "lunch", "dinner", "breakfast", "brunch", "meal"],
  },
  { type: "park", words: ["nature", "outdoors", "park", "garden", "trail", "picnic"] },
  { type: "cafe", words: ["cafe", "coffee", "tea", "bakery", "dessert", "pastry"] },
  { type: "gym", words: ["gym", "fitness", "workout", "exercise", "training"] },
  { type: "spa", words: ["spa", "massage", "wellness", "relax"] },
  { type: "library", words: ["library", "books", "study", "read"] },
  { type: "movie_theater", words: ["movie", "cinema", "theater", "film"] },
  { type: "shopping_mall", words: ["shopping", "mall", "retail", "store", "boutique"] },
  { type: "bar", words: ["bar", "pub", "club", "nightlife", "cocktail"] },
  { type: "landmark", words: ["monument", "landmark", "sightseeing", "attraction", "historic"] },
  { type: "hotel", words: ["hotel", "resort", "lodging", "accommodation"] },
  { type: "beach", words: ["beach", "ocean", "shore", "sand", "surf"] },
];

const IRRELEVANT_NOUNS = new Set([
  "day",
  "time",
  "thing",
  "way",
  "today",
  "yesterday",
  "tomorrow",
  "morning",
  "evening",
  "night",
  "moment",
  "hour",
  "minute",
  "week",
  "month",
  "year",
  "lot",
]);

function pickPlaceType(keyword: string): string | null {
  const lower = keyword.toLowerCase();
  for (const { type, words } of KEYWORD_TO_PLACE_TYPE) {
    if (words.some((w) => lower.includes(w))) return type;
  }
  return null;
}

function filterKeywords(keywords: string[]): string[] {
  const seen = new Set<string>();
  for (const raw of keywords) {
    const k = raw.trim().toLowerCase();
    if (!k || k.length < 3) continue;
    if (IRRELEVANT_NOUNS.has(k)) continue;
    seen.add(k);
  }
  return Array.from(seen);
}

export type NearbyPlace = {
  name: string;
  address: string;
  rating: number | null;
  user_ratings_total: number | null;
  types: string[];
  image_url: string | null;
};

async function geocode(location: string, apiKey: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(location)}&key=${apiKey}`,
      { signal: AbortSignal.timeout(5000) },
    );
    if (!res.ok) return null;
    const body = (await res.json()) as {
      results?: Array<{ geometry?: { location?: { lat: number; lng: number } } }>;
    };
    const loc = body.results?.[0]?.geometry?.location;
    if (!loc) return null;
    return `${loc.lat},${loc.lng}`;
  } catch {
    return null;
  }
}

export async function fetchNearbyPlaces(opts: {
  keywords: string[];
  location: string | null;
  limit?: number;
}): Promise<NearbyPlace[]> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY ?? process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return [];
  if (!opts.location) return [];
  const filtered = filterKeywords(opts.keywords);
  if (filtered.length === 0) return [];

  const geo = await geocode(opts.location, apiKey);
  if (!geo) return [];

  const limit = opts.limit ?? 10;
  const seen = new Map<string, NearbyPlace>();

  // Walk through keywords; bail once we've collected enough places.
  for (const keyword of filtered) {
    if (seen.size >= limit) break;
    const type = pickPlaceType(keyword);
    const queryParam = type ? `type=${type}` : `keyword=${encodeURIComponent(keyword)}`;
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${geo}&radius=5000&${queryParam}&key=${apiKey}`;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) continue;
      const body = (await res.json()) as {
        results?: Array<{
          name?: string;
          vicinity?: string;
          rating?: number;
          user_ratings_total?: number;
          types?: string[];
          photos?: Array<{ photo_reference?: string }>;
        }>;
      };
      for (const result of (body.results ?? []).slice(0, 3)) {
        const name = result.name ?? "";
        if (!name || seen.has(name)) continue;
        const photoRef = result.photos?.[0]?.photo_reference;
        seen.set(name, {
          name,
          address: result.vicinity ?? "",
          rating: typeof result.rating === "number" ? result.rating : null,
          user_ratings_total:
            typeof result.user_ratings_total === "number" ? result.user_ratings_total : null,
          types: result.types ?? [],
          image_url: photoRef
            ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${photoRef}&key=${apiKey}`
            : null,
        });
        if (seen.size >= limit) break;
      }
    } catch (err) {
      console.error(`[places] keyword "${keyword}" failed`, err);
    }
  }

  return Array.from(seen.values())
    .sort((a, b) => {
      const ra = a.rating ?? 0;
      const rb = b.rating ?? 0;
      if (rb !== ra) return rb - ra;
      return (b.user_ratings_total ?? 0) - (a.user_ratings_total ?? 0);
    })
    .slice(0, limit);
}
