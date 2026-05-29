import "server-only";
import { GoogleGenerativeAI, type Content } from "@google/generative-ai";

import { SYSTEM_PROMPT } from "./chat-prompt";
import { appendMessage, touchChatUpdatedAt } from "../db/queries/chats";
import type { ChatMessageRow } from "../db/queries/chats";
import { buildChatContext, formatChatContext } from "./chat-context";

// Lazy-init so `next build`'s page-data step doesn't fail when env is empty.
let cachedClient: GoogleGenerativeAI | null = null;
function getClient(): GoogleGenerativeAI {
  if (cachedClient) return cachedClient;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  cachedClient = new GoogleGenerativeAI(apiKey);
  return cachedClient;
}

type IncomingMessage = { role: "user" | "assistant"; content: string };

export async function streamChatReply(opts: {
  userId: string;
  chatId: string;
  prior: ChatMessageRow[]; // chronological
  userMessage: string;
}): Promise<Response> {
  const context = await buildChatContext(opts.userId, opts.userMessage);
  const contextBlock = formatChatContext(context);

  const history = buildHistory({
    contextBlock,
    prior: opts.prior.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
  });

  const model = getClient().getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: { role: "model", parts: [{ text: SYSTEM_PROMPT }] },
  });

  const chat = model.startChat({ history });
  const result = await chat.sendMessageStream(opts.userMessage);

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      let assistantReply = "";
      // Open with chatId so the client can pin URL state on the first chunk.
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ chatId: opts.chatId })}\n\n`));
      try {
        for await (const chunk of result.stream) {
          const text = chunk.text();
          if (!text) continue;
          assistantReply += text;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ text, chatId: opts.chatId })}\n\n`),
          );
        }
        if (assistantReply.length > 0) {
          await appendMessage(opts.chatId, "assistant", assistantReply);
          await touchChatUpdatedAt(opts.chatId);
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (err) {
        console.error("[chat-stream] error", err);
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ error: "stream failed" })}\n\n`,
          ),
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

function buildHistory({
  contextBlock,
  prior,
}: {
  contextBlock: string;
  prior: IncomingMessage[];
}): Content[] {
  const ctxTurn: Content[] = [
    {
      role: "user",
      parts: [
        {
          text: `Context about me (silently use as background; don't repeat it verbatim):\n\n${contextBlock}`,
        },
      ],
    },
    {
      role: "model",
      parts: [{ text: "Got it. I'll keep that in mind." }],
    },
  ];
  const history = prior.map<Content>((m) => ({
    role: m.role === "user" ? "user" : "model",
    parts: [{ text: m.content }],
  }));
  return [...ctxTurn, ...history];
}

export function generateChatTitle(firstMessage: string): string {
  const trimmed = firstMessage.trim().replace(/\s+/g, " ");
  if (trimmed.length <= 40) return trimmed;
  return `${trimmed.slice(0, 40).trim()}…`;
}
