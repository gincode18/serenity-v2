import "server-only";
import { and, eq, gte, isNotNull } from "drizzle-orm";
import { db, schema } from "../client";

const { journals, userActivities, activities } = schema;

export type DashboardInsights = {
  journalTrends: Array<{
    week: string; // ISO date of the Monday starting the week, e.g. "2026-05-18"
    journalCount: number;
    moodDistribution: Record<string, number>;
    keywordDistribution: Record<string, number>;
  }>;
  activityTrends: Array<{
    week: string;
    completedActivities: number;
    avgActivityDifficulty: number | null;
    activityTypes: { physical: number; mental: number; social: number };
  }>;
  summaryInsights: {
    totalJournals: number;
    totalActivities: number;
    mostCommonMoods: Record<string, number>;
  };
};

// Returns the Monday (UTC) of the ISO week that contains `d`.
function weekStartUTC(d: Date): string {
  const dow = d.getUTCDay(); // 0 = Sun, 1 = Mon, ...
  const diff = dow === 0 ? -6 : 1 - dow; // shift to Monday
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + diff));
  return monday.toISOString().slice(0, 10);
}

function bump(map: Map<string, number>, key: string, by = 1) {
  map.set(key, (map.get(key) ?? 0) + by);
}

export async function getDashboardInsights(
  userId: string,
  daysBack = 90,
): Promise<DashboardInsights> {
  const since = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);

  // Fetch raw rows once, aggregate in JS — simpler and correct vs. translating
  // the plpgsql CTEs into SQLite, and the volume is modest (one user, ~90 days).
  const journalRows = await db
    .select({
      createdAt: journals.createdAt,
      moodTags: journals.moodTags,
      keywords: journals.keywords,
    })
    .from(journals)
    .where(and(eq(journals.userId, userId), gte(journals.createdAt, since)));

  const activityRows = await db
    .select({
      completedAt: userActivities.completedAt,
      difficultyRating: userActivities.difficultyRating,
      category: activities.category,
    })
    .from(userActivities)
    .leftJoin(activities, eq(userActivities.activityId, activities.id))
    .where(
      and(
        eq(userActivities.userId, userId),
        isNotNull(userActivities.completedAt),
        gte(userActivities.completedAt, since),
      ),
    );

  // Journal aggregation -----------------------------------------------
  type JournalBucket = {
    journalCount: number;
    moods: Map<string, number>;
    keywords: Map<string, number>;
  };
  const journalBuckets = new Map<string, JournalBucket>();
  const overallMoods = new Map<string, number>();

  for (const j of journalRows) {
    const week = weekStartUTC(j.createdAt);
    let b = journalBuckets.get(week);
    if (!b) {
      b = { journalCount: 0, moods: new Map(), keywords: new Map() };
      journalBuckets.set(week, b);
    }
    b.journalCount += 1;
    for (const m of j.moodTags ?? []) {
      bump(b.moods, m);
      bump(overallMoods, m);
    }
    for (const k of j.keywords ?? []) {
      bump(b.keywords, k);
    }
  }

  const journalTrends = Array.from(journalBuckets.entries())
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([week, b]) => ({
      week,
      journalCount: b.journalCount,
      moodDistribution: Object.fromEntries(b.moods),
      keywordDistribution: Object.fromEntries(b.keywords),
    }));

  // Activity aggregation ----------------------------------------------
  type ActivityBucket = {
    completedActivities: number;
    difficulties: number[];
    types: { physical: number; mental: number; social: number };
  };
  const activityBuckets = new Map<string, ActivityBucket>();

  for (const a of activityRows) {
    if (!a.completedAt) continue;
    const week = weekStartUTC(a.completedAt);
    let b = activityBuckets.get(week);
    if (!b) {
      b = {
        completedActivities: 0,
        difficulties: [],
        types: { physical: 0, mental: 0, social: 0 },
      };
      activityBuckets.set(week, b);
    }
    b.completedActivities += 1;
    if (a.difficultyRating != null) b.difficulties.push(a.difficultyRating);
    if (a.category === "physical" || a.category === "mental" || a.category === "social") {
      b.types[a.category] += 1;
    }
  }

  const activityTrends = Array.from(activityBuckets.entries())
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([week, b]) => ({
      week,
      completedActivities: b.completedActivities,
      avgActivityDifficulty:
        b.difficulties.length === 0
          ? null
          : Math.round(
              (b.difficulties.reduce((s, x) => s + x, 0) / b.difficulties.length) * 100,
            ) / 100,
      activityTypes: b.types,
    }));

  // Top 5 moods overall ------------------------------------------------
  const mostCommonMoods = Object.fromEntries(
    Array.from(overallMoods.entries())
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5),
  );

  return {
    journalTrends,
    activityTrends,
    summaryInsights: {
      totalJournals: journalRows.length,
      totalActivities: activityRows.length,
      mostCommonMoods,
    },
  };
}
