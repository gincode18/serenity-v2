import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/dal";
import { journalCreateSchema } from "@/lib/validators/journal";
import { createJournal, listJournalsForUser } from "@/lib/db/queries/journals";
import { processJournalLocally } from "@/lib/ai/process-journal";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await listJournalsForUser(session.userId);
  return NextResponse.json(rows);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = journalCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { title, content, location } = parsed.data;
  const journal = await createJournal({
    userId: session.userId,
    title: title ?? null,
    content,
    location: location ? JSON.stringify(location) : null,
  });

  const flaskUrl = process.env.FLASK_API_URL?.trim();
  if (flaskUrl) {
    // Preserve old behavior: hand off to Flask async, it will call our webhook.
    const host = request.headers.get("host") ?? "localhost:3000";
    const protocol = process.env.NODE_ENV === "production" ? "https" : "http";
    const webhookUrl = `${protocol}://${host}/api/journal/webhook`;
    fetch(`${flaskUrl}/journal-async`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: content,
        journal_id: journal.id,
        webhook_url: webhookUrl,
        location: location?.placeName ?? null,
      }),
      signal: AbortSignal.timeout(10000),
    }).catch((err) => {
      console.error(`[journal ${journal.id}] Flask handoff failed, falling back to local processor`, err);
      processJournalLocally(journal.id, session.userId).catch((e) =>
        console.error(`[journal ${journal.id}] local processor failed`, e),
      );
    });
  } else {
    // No Flask configured: kick off Gemini-only enrichment locally.
    processJournalLocally(journal.id, session.userId).catch((err) =>
      console.error(`[journal ${journal.id}] local processor failed`, err),
    );
  }

  return NextResponse.json({ ...journal, status: "processing" });
}
