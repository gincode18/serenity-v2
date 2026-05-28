import { requireSession } from "@/lib/auth/dal";
import { listChatsForUser } from "@/lib/db/queries/chats";
import { ChatList } from "@/components/chat/chat-list";

export const dynamic = "force-dynamic";

export default async function ChatLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const chats = await listChatsForUser(session.userId);
  const items = chats.map((c) => ({
    id: c.id,
    title: c.title,
    updatedAt: c.updatedAt instanceof Date ? c.updatedAt : new Date(c.updatedAt as unknown as number),
    lastMessage: c.lastMessage,
    messageCount: c.messageCount,
  }));

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-0 px-4 py-4 sm:px-6 md:grid-cols-[260px_1fr]">
      <aside className="hidden border-r border-emerald-100 pr-4 md:block dark:border-emerald-900/40">
        <ChatList chats={items} />
      </aside>
      <section className="flex h-[calc(100vh-9rem)] flex-col overflow-hidden rounded-xl border border-emerald-100 bg-background dark:border-emerald-900/40 md:ml-4">
        {children}
      </section>
    </div>
  );
}
