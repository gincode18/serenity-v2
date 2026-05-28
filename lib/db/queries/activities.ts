import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { db, schema } from "../client";

const { activities, userActivities, moodFeedback } = schema;

// Catalog --------------------------------------------------------------
export async function listActivities(category?: string | null) {
  if (category) {
    return db.select().from(activities).where(eq(activities.category, category.toLowerCase()));
  }
  return db.select().from(activities);
}

// Recommendations (port of get_recommended_activities) -----------------
// match_score = |intersect(currentMoodTags, recommendedMoods)| / max(|recommendedMoods|, |currentMoodTags|)
export type Recommendation = {
  activityId: string;
  title: string;
  description: string | null;
  category: string | null;
  matchScore: number;
};

export async function getRecommendedActivities(
  currentMoodTags: string[],
  limit = 5,
): Promise<Recommendation[]> {
  if (currentMoodTags.length === 0) return [];
  const rows = await db.select().from(activities);

  const currentSet = new Set(currentMoodTags.map((t) => t.toLowerCase()));
  return rows
    .map((a) => {
      const recs = (a.recommendedMoods ?? []).map((t) => t.toLowerCase());
      if (recs.length === 0) return null;
      const overlap = recs.filter((m) => currentSet.has(m)).length;
      if (overlap === 0) return null;
      const matchScore = overlap / Math.max(recs.length, currentSet.size);
      return {
        activityId: a.id,
        title: a.title,
        description: a.description,
        category: a.category,
        matchScore,
      };
    })
    .filter((x): x is Recommendation => x !== null)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);
}

// User activities ------------------------------------------------------
export async function listUserActivities(userId: string, status?: string | null) {
  const conditions = [eq(userActivities.userId, userId)];
  if (status) conditions.push(eq(userActivities.status, status));
  return db
    .select({
      id: userActivities.id,
      userId: userActivities.userId,
      activityId: userActivities.activityId,
      status: userActivities.status,
      notes: userActivities.notes,
      plannedAt: userActivities.plannedAt,
      completedAt: userActivities.completedAt,
      difficultyRating: userActivities.difficultyRating,
      reflection: userActivities.reflection,
      activity: {
        title: activities.title,
        description: activities.description,
        category: activities.category,
        estimatedDuration: activities.estimatedDuration,
      },
    })
    .from(userActivities)
    .leftJoin(activities, eq(userActivities.activityId, activities.id))
    .where(and(...conditions))
    .orderBy(asc(userActivities.plannedAt));
}

export async function createUserActivity(input: {
  userId: string;
  activityId: string;
  status: "planned" | "in_progress" | "completed" | "skipped";
  notes?: string | null;
  plannedAt?: Date | null;
}) {
  const [row] = await db
    .insert(userActivities)
    .values({
      userId: input.userId,
      activityId: input.activityId,
      status: input.status,
      notes: input.notes ?? null,
      plannedAt: input.plannedAt ?? null,
    })
    .returning();
  return row;
}

export async function updateUserActivity(
  id: string,
  userId: string,
  patch: Partial<{
    status: "planned" | "in_progress" | "completed" | "skipped";
    notes: string | null;
    plannedAt: Date | null;
    completedAt: Date | null;
    difficultyRating: number | null;
    reflection: string | null;
  }>,
): Promise<{ updated: boolean; foreign: boolean }> {
  const result = db
    .update(userActivities)
    .set(patch)
    .where(and(eq(userActivities.id, id), eq(userActivities.userId, userId)))
    .run();
  if (result.changes > 0) return { updated: true, foreign: false };
  // Determine 403 vs 404: does the row exist at all?
  const [exists] = await db
    .select({ id: userActivities.id })
    .from(userActivities)
    .where(eq(userActivities.id, id))
    .limit(1);
  return { updated: false, foreign: Boolean(exists) };
}

// Mood feedback --------------------------------------------------------
export async function createMoodFeedback(input: {
  userId: string;
  moodTag: string;
  accuracyRating: number;
  feedbackComment?: string | null;
}) {
  const [row] = await db
    .insert(moodFeedback)
    .values({
      userId: input.userId,
      moodTag: input.moodTag,
      accuracyRating: input.accuracyRating,
      feedbackComment: input.feedbackComment ?? null,
    })
    .returning();
  return row;
}

// Suppress unused-warning until a future caller uses it.
void sql;
