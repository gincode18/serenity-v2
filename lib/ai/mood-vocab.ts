// A fixed vocabulary of moods that Gemini classification is constrained to.
//
// Why constrained? Cross-entry mood similarity (used in Phase 7 connections
// and in chat-context recent-mood snapshots) only works when the same feeling
// reliably maps to the same label. Gemini's free-form output drifts between
// "anxious" / "worried" / "on edge" / "tense" for the same emotion. Pinning
// the vocabulary fixes this without losing nuance, since 18 is enough range
// for the wellness use case.
//
// Source: distilled from the old project's 32-label BERT vocabulary, merged
// where labels were near-synonyms (terrified→afraid, furious→angry, etc.) and
// pruned of rarely-useful ones.

export const MOOD_VOCAB = [
  "anxious",
  "angry",
  "sad",
  "lonely",
  "tired",
  "stressed",
  "ashamed",
  "disappointed",
  "calm",
  "peaceful",
  "content",
  "grateful",
  "hopeful",
  "joyful",
  "excited",
  "proud",
  "energetic",
  "reflective",
] as const;

export type Mood = (typeof MOOD_VOCAB)[number];

const MOOD_SET: ReadonlySet<string> = new Set<string>(MOOD_VOCAB as readonly string[]);

export function isMood(value: string): value is Mood {
  return MOOD_SET.has(value);
}

export function filterToVocab(input: string[]): Mood[] {
  const seen = new Set<Mood>();
  for (const raw of input) {
    const lower = raw.trim().toLowerCase();
    if (isMood(lower)) seen.add(lower);
  }
  return Array.from(seen);
}
