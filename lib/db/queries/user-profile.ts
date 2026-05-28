import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "../client";

const { userProfiles } = schema;

export type UserProfileRow = typeof userProfiles.$inferSelect;

export type ConnectionPreferences = {
  mood_match_weight: number;
  activity_match_weight: number;
  context_match_weight: number;
};

export const DEFAULT_CONNECTION_PREFERENCES: ConnectionPreferences = {
  mood_match_weight: 0.5,
  activity_match_weight: 0.3,
  context_match_weight: 0.2,
};

export async function getUserProfile(userId: string): Promise<UserProfileRow | null> {
  const [row] = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId))
    .limit(1);
  return row ?? null;
}

export type UpsertProfileInput = {
  displayName?: string | null;
  bio?: string | null;
  interests?: string[] | null;
  profilePictureUrl?: string | null;
  isDiscoverable?: boolean;
  sharedMoodData?: boolean;
  sharedActivityData?: boolean;
  sharedContextData?: boolean;
  connectionPreferences?: ConnectionPreferences;
};

export async function upsertUserProfile(
  userId: string,
  input: UpsertProfileInput,
): Promise<UserProfileRow> {
  const existing = await getUserProfile(userId);
  if (existing) {
    const [row] = await db
      .update(userProfiles)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(userProfiles.userId, userId))
      .returning();
    return row;
  }
  const [row] = await db
    .insert(userProfiles)
    .values({ userId, ...input })
    .returning();
  return row;
}
