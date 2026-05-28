// Hand-curated fallback when YouTube API isn't configured (or returns nothing).
// Each mood maps to a small pool of evergreen tracks; we pick at random so
// every journal doesn't get the same song.
//
// Picks lean toward the *opposite-but-soothing* direction for negative moods —
// e.g. an anxious entry gets calming music rather than more anxiety-inducing
// content — matching how the old project's `nono`/`yesyes` lists worked.

import type { Mood } from "./mood-vocab";

const POOLS: Record<Mood | "default", string[]> = {
  anxious: [
    "https://www.youtube.com/watch?v=lFcSrYw-ARY",
    "https://www.youtube.com/watch?v=hlWiI4xVXKY",
    "https://www.youtube.com/watch?v=1ZYbU82GVz4",
  ],
  angry: [
    "https://www.youtube.com/watch?v=lCOF9LN_Zxs",
    "https://www.youtube.com/watch?v=lFcSrYw-ARY",
  ],
  sad: [
    "https://www.youtube.com/watch?v=77ZozI0rw7w",
    "https://www.youtube.com/watch?v=XqeJ1kTlvWY",
  ],
  lonely: [
    "https://www.youtube.com/watch?v=77ZozI0rw7w",
    "https://www.youtube.com/watch?v=XqeJ1kTlvWY",
  ],
  tired: [
    "https://www.youtube.com/watch?v=2OEL4P1Rz04",
    "https://www.youtube.com/watch?v=hlWiI4xVXKY",
  ],
  stressed: [
    "https://www.youtube.com/watch?v=hlWiI4xVXKY",
    "https://www.youtube.com/watch?v=WZKW2Hq2fks",
  ],
  ashamed: [
    "https://www.youtube.com/watch?v=77ZozI0rw7w",
    "https://www.youtube.com/watch?v=XqeJ1kTlvWY",
  ],
  disappointed: [
    "https://www.youtube.com/watch?v=77ZozI0rw7w",
    "https://www.youtube.com/watch?v=lCOF9LN_Zxs",
  ],
  calm: [
    "https://www.youtube.com/watch?v=lFcSrYw-ARY",
    "https://www.youtube.com/watch?v=77ZozI0rw7w",
    "https://www.youtube.com/watch?v=XqeJ1kTlvWY",
  ],
  peaceful: [
    "https://www.youtube.com/watch?v=lFcSrYw-ARY",
    "https://www.youtube.com/watch?v=WZKW2Hq2fks",
    "https://www.youtube.com/watch?v=F-6qLrgbjKo",
  ],
  content: [
    "https://www.youtube.com/watch?v=lFcSrYw-ARY",
    "https://www.youtube.com/watch?v=F-6qLrgbjKo",
  ],
  grateful: [
    "https://www.youtube.com/watch?v=lFcSrYw-ARY",
    "https://www.youtube.com/watch?v=WZKW2Hq2fks",
  ],
  hopeful: [
    "https://www.youtube.com/watch?v=F-6qLrgbjKo",
    "https://www.youtube.com/watch?v=WZKW2Hq2fks",
  ],
  joyful: [
    "https://www.youtube.com/watch?v=9EKi2E9dVY8",
    "https://www.youtube.com/watch?v=F-6qLrgbjKo",
  ],
  excited: [
    "https://www.youtube.com/watch?v=9EKi2E9dVY8",
    "https://www.youtube.com/watch?v=lCOF9LN_Zxs",
  ],
  proud: [
    "https://www.youtube.com/watch?v=F-6qLrgbjKo",
    "https://www.youtube.com/watch?v=9EKi2E9dVY8",
  ],
  energetic: [
    "https://www.youtube.com/watch?v=9EKi2E9dVY8",
    "https://www.youtube.com/watch?v=lCOF9LN_Zxs",
  ],
  reflective: [
    "https://www.youtube.com/watch?v=77ZozI0rw7w",
    "https://www.youtube.com/watch?v=XqeJ1kTlvWY",
  ],
  default: ["https://www.youtube.com/watch?v=F-6qLrgbjKo"],
};

export function fallbackSongForMood(mood: Mood | null | undefined): string {
  const pool = (mood && POOLS[mood]) || POOLS.default;
  return pool[Math.floor(Math.random() * pool.length)];
}
