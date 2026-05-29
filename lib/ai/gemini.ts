import "server-only";
import { GoogleGenerativeAI, type GenerativeModel } from "@google/generative-ai";

import { filterToVocab, MOOD_VOCAB, type Mood } from "./mood-vocab";

// Lazy-init the Gemini client + models so `next build` doesn't throw when env
// vars aren't set (the build's "collect page data" step imports every route
// module without runtime env). All public helpers below call these getters
// instead of holding top-level references.
let cachedClient: GoogleGenerativeAI | null = null;

function getClient(): GoogleGenerativeAI {
  if (cachedClient) return cachedClient;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  cachedClient = new GoogleGenerativeAI(apiKey);
  return cachedClient;
}

function chatModel(): GenerativeModel {
  return getClient().getGenerativeModel({ model: "gemini-2.5-flash" });
}

// flash-lite is cheaper + separate quota bucket — use it for short utility prompts.
export function liteModel(): GenerativeModel {
  return getClient().getGenerativeModel({ model: "gemini-2.5-flash-lite" });
}

function embeddingModel(): GenerativeModel {
  return getClient().getGenerativeModel({ model: "gemini-embedding-001" });
}

export const EMBEDDING_DIM = 768;

function stripFence(text: string): string {
  return text
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();
}

async function generateJsonArray(prompt: string): Promise<string[]> {
  const res = await chatModel().generateContent(prompt);
  const txt = stripFence((await res.response).text());
  try {
    const parsed = JSON.parse(txt);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export async function generateTags(content: string): Promise<string[]> {
  return generateJsonArray(
    `Generate 3-5 relevant tags for this journal entry. Return ONLY a JSON array of strings, no prose or markdown. Example: ["tag1","tag2","tag3"]. Content: ${content}`,
  );
}

export async function generateMoodTags(content: string): Promise<Mood[]> {
  const raw = await generateJsonArray(
    `Identify 2-4 mood/emotion labels present in this journal entry.
Pick ONLY from this exact list and use the exact spelling:
${MOOD_VOCAB.join(", ")}

If multiple moods apply, list the strongest first. Return ONLY a JSON array of lowercase strings drawn from that list. No prose, no markdown, no extra labels. Content: ${content}`,
  );
  return filterToVocab(raw);
}

export async function generateKeywords(content: string): Promise<string[]> {
  return generateJsonArray(
    `Extract 3-7 single-word lowercase keywords describing this journal entry. Return ONLY a JSON array of strings, no prose or markdown. Content: ${content}`,
  );
}

export async function generateSummary(content: string): Promise<string> {
  const res = await chatModel().generateContent(
    `Write a 1-2 sentence summary of this journal entry in the first person, as if continuing the writer's own voice. No preamble. Content: ${content}`,
  );
  return (await res.response).text().trim();
}

export type JournalEmbeddingInput = {
  title?: string | null;
  content: string;
  summary?: string | null;
  moodTags?: string[] | null;
  keywords?: string[] | null;
  tags?: string[] | null;
  song?: string | null;
};

export async function generateJournalEmbedding(j: JournalEmbeddingInput): Promise<number[]> {
  const text = `
Title: ${j.title ?? ""}
Content: ${j.content}
Summary: ${j.summary ?? ""}
Mood Tags: ${(j.moodTags ?? []).join(", ")}
Keywords: ${(j.keywords ?? []).join(", ")}
Song: ${j.song ?? ""}
Tags: ${(j.tags ?? []).join(", ")}
  `.trim();

  // gemini-embedding-001 defaults to 3072 dims; we request 768 to match our vec0 table.
  // outputDimensionality is supported by the REST API but not yet typed in @google/generative-ai.
  const model = embeddingModel();
  const res = await model.embedContent({
    content: { role: "user", parts: [{ text }] },
    outputDimensionality: EMBEDDING_DIM,
  } as unknown as Parameters<typeof model.embedContent>[0]);
  const vec = res.embedding.values;
  if (vec.length !== EMBEDDING_DIM) {
    throw new Error(`Embedding dim mismatch: got ${vec.length}, expected ${EMBEDDING_DIM}`);
  }
  return vec;
}
