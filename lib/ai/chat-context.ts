import "server-only";
import { generateJournalEmbedding } from "./gemini";
import { listActivities } from "../db/queries/activities";
import { listJournalsBetween, matchJournals, type MatchResult } from "../db/queries/journals";
import { listUserContext, type UserContextRow } from "../db/queries/user-context";

const RECENT_DAYS = 14;
const TOP_K_JOURNALS = 3;
const TOP_K_USER_CONTEXT = 6;

export type ChatContext = {
  recentMoods: string[]; // top 5 most common from last 14d
  relevantJournals: MatchResult[]; // semantically similar to user query
  activities: Array<{
    title: string;
    description: string | null;
    category: string | null;
    recommendedMoods: string[] | null;
    estimatedDuration: number | null;
  }>;
  userContext: UserContextRow[]; // user-curated memory entries
};

export async function buildChatContext(
  userId: string,
  userMessage: string,
): Promise<ChatContext> {
  const [recentMoods, relevantJournals, activities, userContext] = await Promise.all([
    fetchRecentMoods(userId),
    fetchRelevantJournals(userId, userMessage),
    listActivities().then((rows) =>
      rows.map((a) => ({
        title: a.title,
        description: a.description,
        category: a.category,
        recommendedMoods: a.recommendedMoods,
        estimatedDuration: a.estimatedDuration,
      })),
    ),
    fetchUserContext(userId, userMessage),
  ]);
  return { recentMoods, relevantJournals, activities, userContext };
}

async function fetchRecentMoods(userId: string): Promise<string[]> {
  const end = Date.now();
  const start = end - RECENT_DAYS * 24 * 60 * 60 * 1000;
  const journals = await listJournalsBetween(userId, start, end);
  const counts = new Map<string, number>();
  for (const j of journals) {
    for (const m of j.moodTags ?? []) {
      counts.set(m, (counts.get(m) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([m]) => m);
}

async function fetchRelevantJournals(userId: string, userMessage: string): Promise<MatchResult[]> {
  if (!userMessage.trim()) return [];
  try {
    const embedding = await generateJournalEmbedding({
      content: userMessage,
      title: null,
      summary: null,
      moodTags: [],
      keywords: [],
      tags: [],
      song: null,
    });
    return matchJournals({
      userId,
      queryEmbedding: embedding,
      matchThreshold: 0.5,
      matchCount: TOP_K_JOURNALS,
    });
  } catch (err) {
    console.error("[chat-context] vector search failed", err);
    return [];
  }
}

async function fetchUserContext(userId: string, userMessage: string): Promise<UserContextRow[]> {
  // Pull the full set, then keep entries whose name/type/notes contain any
  // word from the user message. Fall back to most-recently-updated when
  // nothing overlaps so the assistant still has some memory available.
  const all = await listUserContext(userId);
  if (all.length === 0) return [];
  const tokens = userMessage
    .toLowerCase()
    .split(/\W+/)
    .filter((t) => t.length > 2);
  if (tokens.length === 0) return all.slice(0, TOP_K_USER_CONTEXT);
  const scored = all.map((row) => {
    const haystack = `${row.entityName} ${row.entityType} ${JSON.stringify(row.information ?? {})}`.toLowerCase();
    const score = tokens.reduce((s, t) => s + (haystack.includes(t) ? 1 : 0), 0);
    return { row, score };
  });
  const matched = scored.filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
  const picks = matched.length > 0 ? matched : scored.slice(0, TOP_K_USER_CONTEXT);
  return picks.slice(0, TOP_K_USER_CONTEXT).map((x) => x.row);
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
});

export function formatChatContext(ctx: ChatContext): string {
  const lines: string[] = [];

  if (ctx.userContext.length > 0) {
    lines.push("Things I want you to remember about me:");
    for (const c of ctx.userContext) {
      const notes =
        c.information && typeof (c.information as Record<string, unknown>).notes === "string"
          ? ` — ${(c.information as Record<string, unknown>).notes}`
          : "";
      lines.push(`- ${c.entityName} (${c.entityType})${notes}`);
    }
  }

  if (ctx.recentMoods.length > 0) {
    lines.push(`\nRecent moods (last ${RECENT_DAYS} days): ${ctx.recentMoods.join(", ")}`);
  } else {
    lines.push("\nNo journal entries in the last 2 weeks.");
  }

  if (ctx.relevantJournals.length > 0) {
    lines.push("\nRelevant past journal entries:");
    for (const j of ctx.relevantJournals) {
      const when = dateFormatter.format(j.createdAt);
      const title = j.title ? `"${j.title}"` : "(untitled)";
      const summary = j.summary ?? j.content.slice(0, 200);
      const moods = (j.moodTags ?? []).join(", ");
      lines.push(`- ${when} ${title} [${moods}] :: ${summary}`);
    }
  }

  if (ctx.activities.length > 0) {
    lines.push("\nAvailable wellness activities you can suggest:");
    for (const a of ctx.activities.slice(0, 10)) {
      const moods = a.recommendedMoods?.join(", ") ?? "any mood";
      lines.push(`- ${a.title} (${a.category ?? "general"}, ~${a.estimatedDuration ?? "?"}m, good for: ${moods})`);
    }
  }

  return lines.join("\n");
}
