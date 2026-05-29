import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, schema, sqliteConn } from "../client";

const { journals } = schema;

export type JournalRow = typeof journals.$inferSelect;

const journalListColumns = {
  id: journals.id,
  userId: journals.userId,
  title: journals.title,
  content: journals.content,
  summary: journals.summary,
  moodTags: journals.moodTags,
  keywords: journals.keywords,
  sentences: journals.sentences,
  tags: journals.tags,
  song: journals.song,
  isProcessing: journals.isProcessing,
  createdAt: journals.createdAt,
} as const;

export async function listJournalsForUser(userId: string) {
  return db
    .select(journalListColumns)
    .from(journals)
    .where(eq(journals.userId, userId))
    .orderBy(desc(journals.createdAt));
}

export async function getJournal(id: string, userId: string) {
  const [row] = await db
    .select()
    .from(journals)
    .where(and(eq(journals.id, id), eq(journals.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function createJournal(input: {
  userId: string;
  title?: string | null;
  content: string;
  tags?: string[] | null;
  location?: string | null;
}) {
  const [row] = await db
    .insert(journals)
    .values({
      userId: input.userId,
      title: input.title ?? null,
      content: input.content,
      tags: input.tags ?? null,
      location: input.location ?? null,
      isProcessing: true,
    })
    .returning();
  return row;
}

export async function updateJournalProcessed(
  id: string,
  patch: Partial<Pick<JournalRow, "summary" | "moodTags" | "keywords" | "sentences" | "song" | "latestArticles" | "nearbyPlaces" | "tags">>,
) {
  await db
    .update(journals)
    .set({ ...patch, isProcessing: false })
    .where(eq(journals.id, id));
}

export async function deleteJournal(id: string, userId: string): Promise<boolean> {
  const res = db
    .delete(journals)
    .where(and(eq(journals.id, id), eq(journals.userId, userId)))
    .run();
  if (res.changes > 0) {
    sqliteConn.prepare("DELETE FROM journal_embeddings WHERE journal_id = ?").run(id);
    return true;
  }
  return false;
}

// Vector storage --------------------------------------------------------
export function setJournalEmbedding(journalId: string, embedding: number[]) {
  const buf = Buffer.from(new Float32Array(embedding).buffer);
  sqliteConn
    .prepare("INSERT OR REPLACE INTO journal_embeddings (journal_id, embedding) VALUES (?, ?)")
    .run(journalId, buf);
}

// Date-filtered list (port of get_journals_by_date) --------------------
export async function listJournalsByDate(
  userId: string,
  year?: number,
  month?: number,
  limit = 50,
) {
  const conditions = [eq(journals.userId, userId)];
  if (year !== undefined) {
    conditions.push(sql`CAST(strftime('%Y', ${journals.createdAt} / 1000, 'unixepoch') AS INTEGER) = ${year}`);
  }
  if (month !== undefined) {
    conditions.push(sql`CAST(strftime('%m', ${journals.createdAt} / 1000, 'unixepoch') AS INTEGER) = ${month}`);
  }
  return db
    .select(journalListColumns)
    .from(journals)
    .where(and(...conditions))
    .orderBy(desc(journals.createdAt))
    .limit(limit);
}

// Date range stats (port of get_journal_stats_by_period) ---------------
export async function listJournalsBetween(userId: string, startMs: number, endMs: number) {
  return db
    .select(journalListColumns)
    .from(journals)
    .where(
      and(
        eq(journals.userId, userId),
        sql`${journals.createdAt} BETWEEN ${startMs} AND ${endMs}`,
      ),
    )
    .orderBy(desc(journals.createdAt));
}

// Vector search (port of match_journals) -------------------------------
// Returns rows ordered by cosine similarity (1 - distance). Higher = more similar.
export type MatchResult = JournalRow & { similarity: number };

export function matchJournals(opts: {
  userId: string;
  queryEmbedding: number[];
  matchThreshold: number;
  matchCount: number;
  targetDate?: Date;
}): MatchResult[] {
  const queryBuf = Buffer.from(new Float32Array(opts.queryEmbedding).buffer);
  const targetDateIso = opts.targetDate?.toISOString().slice(0, 10) ?? null;

  // We join the vec0 virtual table to journals. Date-match boost mirrors the
  // original plpgsql: an exact-date journal is forced to similarity 1.0.
  //
  // NOTE: using anonymous `?` placeholders bound in order. Numbered (`?N`)
  // placeholders that *repeat* in the SQL trip up better-sqlite3 12's
  // parameter accounting ("Too many parameter values were provided") even
  // though sqlite itself supports them. Verbose but unambiguous.
  const rows = sqliteConn
    .prepare(
      `
      SELECT
        j.*,
        CASE
          WHEN ? IS NOT NULL AND date(j.created_at / 1000, 'unixepoch') = ? THEN 1.0
          ELSE 1.0 - vec_distance_cosine(e.embedding, ?)
        END AS similarity
      FROM journal_embeddings e
      JOIN journals j ON j.id = e.journal_id
      WHERE j.user_id = ?
        AND (
          (? IS NOT NULL AND date(j.created_at / 1000, 'unixepoch') = ?)
          OR (1.0 - vec_distance_cosine(e.embedding, ?) > ?)
        )
      ORDER BY similarity DESC, j.created_at DESC
      LIMIT ?
      `,
    )
    .all(
      targetDateIso, //        CASE WHEN ?
      targetDateIso, //        CASE = ?
      queryBuf, //             CASE ELSE vec_distance_cosine
      opts.userId, //          WHERE user_id = ?
      targetDateIso, //        WHERE ? IS NOT NULL
      targetDateIso, //        WHERE date = ?
      queryBuf, //             WHERE vec_distance_cosine
      opts.matchThreshold, //  WHERE > ?
      opts.matchCount, //      LIMIT ?
    ) as RawJournalRow[];

  // Map snake_case raw columns to the camelCase shape callers expect.
  // Drizzle's column aliasing only kicks in for `db.select()` calls — raw
  // `sqliteConn.prepare().all()` returns the on-disk column names verbatim.
  return rows.map<MatchResult>((row) => ({
    id: row.id,
    userId: row.user_id,
    title: row.title,
    content: row.content,
    summary: row.summary,
    moodTags: parseJson<string[]>(row.mood_tags),
    song: row.song,
    keywords: parseJson<string[]>(row.keywords),
    latestArticles: parseJson(row.latest_articles),
    nearbyPlaces: parseJson(row.nearby_places),
    sentences: parseJson<string[]>(row.sentences),
    tags: parseJson<string[]>(row.tags),
    isProcessing: Boolean(row.is_processing),
    location: row.location,
    createdAt: new Date(row.created_at),
    similarity: row.similarity,
  }));
}

// Shape returned by the raw vector-search SQL above — mirrors the actual
// SQLite column names, NOT the Drizzle camelCase aliases.
type RawJournalRow = {
  id: string;
  user_id: string;
  title: string | null;
  content: string;
  summary: string | null;
  mood_tags: string | null;
  song: string | null;
  keywords: string | null;
  latest_articles: string | null;
  nearby_places: string | null;
  sentences: string | null;
  tags: string | null;
  is_processing: number;
  location: string | null;
  created_at: number;
  similarity: number;
};

function parseJson<T = unknown>(v: unknown): T | null {
  if (v == null) return null;
  if (typeof v !== "string") return v as T;
  try {
    return JSON.parse(v) as T;
  } catch {
    return null;
  }
}
