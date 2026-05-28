import "server-only";
import { and, desc, eq, like, or, sql } from "drizzle-orm";
import { db, schema } from "../client";

const { userContext } = schema;

export type UserContextRow = typeof userContext.$inferSelect;

export async function listUserContext(userId: string, query?: string | null) {
  if (query && query.trim()) {
    const needle = `%${query.trim()}%`;
    return db
      .select()
      .from(userContext)
      .where(
        and(
          eq(userContext.userId, userId),
          or(
            like(userContext.entityName, needle),
            like(userContext.entityType, needle),
            // information is JSON-as-text; LIKE works directly.
            sql`${userContext.information} LIKE ${needle}`,
          ),
        ),
      )
      .orderBy(desc(userContext.updatedAt));
  }
  return db
    .select()
    .from(userContext)
    .where(eq(userContext.userId, userId))
    .orderBy(desc(userContext.updatedAt));
}

export async function getUserContext(id: string, userId: string) {
  const [row] = await db
    .select()
    .from(userContext)
    .where(and(eq(userContext.id, id), eq(userContext.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function createUserContext(input: {
  userId: string;
  entityName: string;
  entityType: string;
  information: Record<string, unknown>;
  relevanceScore?: number | null;
}) {
  const [row] = await db
    .insert(userContext)
    .values({
      userId: input.userId,
      entityName: input.entityName,
      entityType: input.entityType,
      information: input.information,
      relevanceScore: input.relevanceScore ?? 0.8,
    })
    .returning();
  return row;
}

export async function updateUserContext(
  id: string,
  userId: string,
  patch: Partial<{
    entityName: string;
    entityType: string;
    information: Record<string, unknown>;
    relevanceScore: number | null;
  }>,
): Promise<UserContextRow | null> {
  const [row] = await db
    .update(userContext)
    .set({ ...patch, updatedAt: new Date() })
    .where(and(eq(userContext.id, id), eq(userContext.userId, userId)))
    .returning();
  return row ?? null;
}

export async function deleteUserContext(id: string, userId: string): Promise<boolean> {
  const result = db
    .delete(userContext)
    .where(and(eq(userContext.id, id), eq(userContext.userId, userId)))
    .run();
  return result.changes > 0;
}
