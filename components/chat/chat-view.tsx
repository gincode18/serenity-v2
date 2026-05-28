"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import { MessageBubble, type ChatRole } from "./message-bubble";

type Message = {
  id: string;
  role: ChatRole;
  content: string;
};

const SUGGESTED_PROMPTS = [
  "I'm feeling anxious about something at work — can we talk through it?",
  "Help me wind down before bed.",
  "I had a great day today — let me tell you about it.",
  "What's something small I could do right now to feel better?",
];

export function ChatView({
  initialChatId = null,
  initialMessages = [],
  initialTitle = null,
}: {
  initialChatId?: string | null;
  initialMessages?: Message[];
  initialTitle?: string | null;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [chatId, setChatId] = useState<string | null>(initialChatId);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const navigatedForNewChatRef = useRef(false);

  // Autoscroll on new content
  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, streamingText, isStreaming]);

  // Clean up an in-flight stream if we unmount
  useEffect(() => () => abortRef.current?.abort(), []);

  async function sendMessage(text: string) {
    if (!text.trim() || isStreaming) return;

    const userMessage: Message = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: text,
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setStreamingText("");
    setIsStreaming(true);
    navigatedForNewChatRef.current = false;

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId, message: text }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error ?? `HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assembled = "";
      let receivedChatId: string | null = chatId;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // SSE frames are split by blank lines
        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";
        for (const frame of frames) {
          const dataLine = frame.split("\n").find((l) => l.startsWith("data:"));
          if (!dataLine) continue;
          const payload = dataLine.slice(5).trim();
          if (payload === "[DONE]") continue;
          try {
            const parsed = JSON.parse(payload) as {
              text?: string;
              chatId?: string;
              error?: string;
            };
            if (parsed.error) throw new Error(parsed.error);
            if (parsed.chatId && parsed.chatId !== receivedChatId) {
              receivedChatId = parsed.chatId;
              if (!chatId && !navigatedForNewChatRef.current) {
                // We just created a new chat — push the URL without a reload.
                navigatedForNewChatRef.current = true;
                window.history.replaceState(null, "", `/chat/${parsed.chatId}`);
                setChatId(parsed.chatId);
              }
            }
            if (parsed.text) {
              assembled += parsed.text;
              setStreamingText(assembled);
            }
          } catch (err) {
            console.error("SSE parse error", err, payload);
          }
        }
      }

      // Commit the streamed reply into the message list and clear the streaming buffer.
      if (assembled.length > 0) {
        setMessages((prev) => [
          ...prev,
          { id: `temp-asst-${Date.now()}`, role: "assistant", content: assembled },
        ]);
      }
      setStreamingText("");
      // Refresh server data so the chat list (last_message, count) updates everywhere.
      startTransition(() => router.refresh());
    } catch (err) {
      if (controller.signal.aborted) return;
      toast.error("Chat error", {
        description: err instanceof Error ? err.message : "Try again in a moment.",
      });
      // Roll back the optimistic user message on hard failure.
      setMessages((prev) => prev.filter((m) => m.id !== userMessage.id));
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  }

  const isEmpty = messages.length === 0 && !isStreaming;

  return (
    <div className="flex h-full flex-col">
      {initialTitle ? (
        <header className="border-b border-emerald-100 bg-background/80 px-4 py-3 dark:border-emerald-900/40">
          <h1 className="truncate font-heading text-sm font-medium text-emerald-800 dark:text-emerald-300">
            {initialTitle}
          </h1>
        </header>
      ) : null}

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        {isEmpty ? (
          <EmptyState onPick={(text) => void sendMessage(text)} />
        ) : (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
            {messages.map((m) => (
              <MessageBubble key={m.id} role={m.role} content={m.content} />
            ))}
            {isStreaming ? (
              <MessageBubble role="assistant" content={streamingText} isStreaming />
            ) : null}
          </div>
        )}
      </div>

      <div className="border-t border-emerald-100 bg-background/80 p-3 dark:border-emerald-900/40 sm:p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="mx-auto flex w-full max-w-2xl items-end gap-2"
        >
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Share what's on your mind…"
            rows={1}
            className={cn(
              "min-h-10 max-h-48 resize-none border-emerald-200 bg-background focus-visible:ring-emerald-300 dark:border-emerald-800/40",
            )}
          />
          <Button
            type="submit"
            disabled={!input.trim() || isStreaming}
            className="h-10 bg-emerald-600 text-white hover:bg-emerald-700"
          >
            {isStreaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span className="sr-only">Send</span>
          </Button>
        </form>
      </div>
    </div>
  );
}

function EmptyState({ onPick }: { onPick: (text: string) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 py-12 text-center"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
        <Sparkles className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
      </div>
      <div className="space-y-1">
        <h2 className="font-heading text-xl text-emerald-800 dark:text-emerald-300">
          Hey, I'm here for you
        </h2>
        <p className="text-sm text-muted-foreground">
          Share what's on your mind, or pick a prompt to start.
        </p>
      </div>
      <ul className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
        {SUGGESTED_PROMPTS.map((p) => (
          <li key={p}>
            <button
              type="button"
              onClick={() => onPick(p)}
              className="w-full rounded-lg border border-emerald-100 bg-background px-4 py-3 text-left text-sm text-emerald-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50 dark:border-emerald-900/40 dark:text-emerald-300 dark:hover:bg-emerald-900/20"
            >
              {p}
            </button>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}
