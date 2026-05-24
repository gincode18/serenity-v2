import "server-only";
import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  throw new Error("GEMINI_API_KEY is not set");
}

const genAI = new GoogleGenerativeAI(apiKey);
const chatModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
const embeddingModel = genAI.getGenerativeModel({ model: "gemini-embedding-001" });

export const EMBEDDING_DIM = 768;

function stripFence(text: string): string {
  return text
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();
}

async function generateJsonArray(prompt: string): Promise<string[]> {
  const res = await chatModel.generateContent(prompt);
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

export async function generateMoodTags(content: string): Promise<string[]> {
  return generateJsonArray(
    `Identify 2-5 mood/emotion labels present in this journal entry. Return ONLY a JSON array of lowercase single-word emotions (e.g. ["anxious","hopeful","tired"]). No prose or markdown. Content: ${content}`,
  );
}

export async function generateKeywords(content: string): Promise<string[]> {
  return generateJsonArray(
    `Extract 3-7 single-word lowercase keywords describing this journal entry. Return ONLY a JSON array of strings, no prose or markdown. Content: ${content}`,
  );
}

export async function generateSummary(content: string): Promise<string> {
  const res = await chatModel.generateContent(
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
  const res = await embeddingModel.embedContent({
    content: { role: "user", parts: [{ text }] },
    outputDimensionality: EMBEDDING_DIM,
  } as unknown as Parameters<typeof embeddingModel.embedContent>[0]);
  const vec = res.embedding.values;
  if (vec.length !== EMBEDDING_DIM) {
    throw new Error(`Embedding dim mismatch: got ${vec.length}, expected ${EMBEDDING_DIM}`);
  }
  return vec;
}
