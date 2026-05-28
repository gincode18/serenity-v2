import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/dal";
import {
  appendMessage,
  createChat,
  getChat,
  listChatsForUser,
  recentMessagesForChat,
  touchChatUpdatedAt,
} from "@/lib/db/queries/chats";
import { chatPostSchema } from "@/lib/validators/chat";
import { generateChatTitle, streamChatReply } from "@/lib/ai/chat-stream";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await listChatsForUser(session.userId);
  return NextResponse.json(rows);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = chatPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  let chatId = parsed.data.chatId ?? null;

  // Resolve or create the chat row
  if (chatId) {
    const existing = await getChat(chatId, session.userId);
    if (!existing) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }
    await touchChatUpdatedAt(chatId);
  } else {
    const created = await createChat(session.userId, generateChatTitle(parsed.data.message));
    chatId = created.id;
  }

  // Save user message immediately so it survives even if the model stream fails.
  await appendMessage(chatId, "user", parsed.data.message);

  // Pull chronological history (excluding the just-saved user message — we pass it separately to sendMessageStream).
  const all = await recentMessagesForChat(chatId, session.userId, 21);
  const prior = all.slice(0, -1);

  return streamChatReply({
    userId: session.userId,
    chatId,
    prior,
    userMessage: parsed.data.message,
  });
}
