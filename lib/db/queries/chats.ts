import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "../client";

const { chats, chatMessages } = schema;

export type ChatRow = typeof chats.$inferSelect;
export type ChatMessageRow = typeof chatMessages.$inferSelect;

// list chats for a user with last_message + message_count (port of get_user_chats)
export async function listChatsForUser(userId: string) {
  const baseRows = await db
    .select({
      id: chats.id,
      title: chats.title,
      createdAt: chats.createdAt,
      updatedAt: chats.updatedAt,
    })
    .from(chats)
    .where(eq(chats.userId, userId))
    .orderBy(desc(chats.updatedAt));

  if (baseRows.length === 0) return [];

  // Aggregate counts + most-recent message in one pass.
  const stats = await db.all<{ chat_id: string; cnt: number; last_message: string | null }>(
    sql`
      SELECT
        chat_id,
        COUNT(*) AS cnt,
        (SELECT content FROM chat_messages m2
          WHERE m2.chat_id = m.chat_id
          ORDER BY m2.created_at DESC LIMIT 1) AS last_message
      FROM chat_messages m
      WHERE chat_id IN (SELECT id FROM chats WHERE user_id = ${userId})
      GROUP BY chat_id
    `,
  );
  const statsByChatId = new Map(stats.map((s) => [s.chat_id, s]));

  return baseRows.map((r) => {
    const s = statsByChatId.get(r.id);
    return {
      ...r,
      messageCount: s?.cnt ?? 0,
      lastMessage: s?.last_message ?? null,
    };
  });
}

export async function getChat(id: string, userId: string) {
  const [row] = await db
    .select()
    .from(chats)
    .where(and(eq(chats.id, id), eq(chats.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function listMessagesForChat(chatId: string, userId: string) {
  // Caller verifies ownership via getChat first; but defend in depth via a join.
  const rows = await db
    .select({
      id: chatMessages.id,
      chatId: chatMessages.chatId,
      role: chatMessages.role,
      content: chatMessages.content,
      createdAt: chatMessages.createdAt,
    })
    .from(chatMessages)
    .innerJoin(chats, eq(chatMessages.chatId, chats.id))
    .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
    .orderBy(asc(chatMessages.createdAt));
  return rows;
}

export async function createChat(userId: string, title: string): Promise<ChatRow> {
  const [row] = await db.insert(chats).values({ userId, title }).returning();
  return row;
}

export async function touchChatUpdatedAt(chatId: string): Promise<void> {
  await db.update(chats).set({ updatedAt: new Date() }).where(eq(chats.id, chatId));
}

export async function appendMessage(
  chatId: string,
  role: "user" | "assistant",
  content: string,
): Promise<ChatMessageRow> {
  const [row] = await db
    .insert(chatMessages)
    .values({ chatId, role, content })
    .returning();
  return row;
}

export async function deleteChat(id: string, userId: string): Promise<boolean> {
  const result = db
    .delete(chats)
    .where(and(eq(chats.id, id), eq(chats.userId, userId)))
    .run();
  return result.changes > 0;
}

// Most recent messages for context (oldest first), capped.
export async function recentMessagesForChat(
  chatId: string,
  userId: string,
  limit = 20,
): Promise<ChatMessageRow[]> {
  // Pull last N in DESC order, then reverse for chronological context.
  const rows = await db
    .select({
      id: chatMessages.id,
      chatId: chatMessages.chatId,
      role: chatMessages.role,
      content: chatMessages.content,
      createdAt: chatMessages.createdAt,
    })
    .from(chatMessages)
    .innerJoin(chats, eq(chatMessages.chatId, chats.id))
    .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
    .orderBy(desc(chatMessages.createdAt))
    .limit(limit);
  return rows.reverse();
}
