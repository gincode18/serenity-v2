import { NextResponse } from "next/server";
import { db, schema } from "@/lib/db/client";
import { eq } from "drizzle-orm";
import { flaskWebhookSchema } from "@/lib/validators/journal";
import { generateJournalEmbedding } from "@/lib/ai/gemini";
import { getJournal, setJournalEmbedding, updateJournalProcessed } from "@/lib/db/queries/journals";

// Receives processed payload from the Flask ML service and finalizes a journal.
// Currently unauthenticated; if FLASK is hosted externally, add a shared-secret
// header check via env FLASK_WEBHOOK_SECRET.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = flaskWebhookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  const data = parsed.data;

  const [journal] = await db
    .select()
    .from(schema.journals)
    .where(eq(schema.journals.id, data.journal_id))
    .limit(1);
  if (!journal) return NextResponse.json({ error: "Journal not found" }, { status: 404 });

  const moodTags = data.predictions ?? null;
  const keywords = data.keywords ?? null;
  const sentences = data.sentences ?? null;
  const summary = data.summary ?? null;
  const song = data.song ?? journal.song;
  const latestArticles = data.latest_articles ? { articles: data.latest_articles } : null;
  const nearbyPlaces = data.nearby_places ? { places: data.nearby_places } : null;

  await updateJournalProcessed(data.journal_id, {
    summary,
    moodTags,
    keywords,
    sentences,
    song,
    latestArticles,
    nearbyPlaces,
  });

  try {
    const embedding = await generateJournalEmbedding({
      title: journal.title,
      content: journal.content,
      summary,
      moodTags,
      keywords,
      tags: journal.tags,
      song,
    });
    setJournalEmbedding(data.journal_id, embedding);
  } catch (err) {
    console.error(`[webhook ${data.journal_id}] embedding generation failed`, err);
  }

  return NextResponse.json({ ok: true });
}
