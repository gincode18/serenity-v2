import { notFound } from "next/navigation";

import { requireSession } from "@/lib/auth/dal";
import { getChat, listMessagesForChat } from "@/lib/db/queries/chats";
import { ChatView } from "@/components/chat/chat-view";

export default async function ChatDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const chat = await getChat(id, session.userId);
  if (!chat) notFound();

  const messages = await listMessagesForChat(id, session.userId);

  return (
    <ChatView
      initialChatId={chat.id}
      initialTitle={chat.title}
      initialMessages={messages.map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: m.content,
      }))}
    />
  );
}
