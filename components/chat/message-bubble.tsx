"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

export type ChatRole = "user" | "assistant";

export function MessageBubble({
  role,
  content,
  isStreaming,
}: {
  role: ChatRole;
  content: string;
  isStreaming?: boolean;
}) {
  const isUser = role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={cn("flex gap-3", isUser ? "justify-end" : "justify-start")}
    >
      {!isUser ? (
        <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
          <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
        </div>
      ) : null}
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
          isUser
            ? "rounded-br-md bg-emerald-600 text-white"
            : "rounded-bl-md border border-emerald-100 bg-background text-foreground dark:border-emerald-900/40",
        )}
      >
        {content ? (
          <div className="prose prose-sm max-w-none dark:prose-invert prose-p:my-1.5 prose-pre:my-2 prose-code:before:hidden prose-code:after:hidden">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ ...props }) => (
                  <a
                    {...props}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "break-all underline-offset-2 hover:underline",
                      isUser ? "text-emerald-100" : "text-emerald-700 dark:text-emerald-400",
                    )}
                  />
                ),
                code: ({ className, children, ...props }) => {
                  const inline = !className?.includes("language-");
                  return (
                    <code
                      className={cn(
                        "rounded font-mono text-[0.85em]",
                        inline
                          ? isUser
                            ? "bg-emerald-700/40 px-1 py-0.5"
                            : "bg-muted px-1 py-0.5"
                          : "block bg-muted p-2",
                        className,
                      )}
                      {...props}
                    >
                      {children}
                    </code>
                  );
                },
              }}
            >
              {content}
            </ReactMarkdown>
          </div>
        ) : isStreaming ? (
          <TypingDots />
        ) : null}
        {isStreaming && content ? <span className="ml-0.5 inline-block h-3 w-[2px] animate-pulse bg-current align-text-bottom" /> : null}
      </div>
    </motion.div>
  );
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-400" style={{ animationDelay: "0ms" }} />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-400" style={{ animationDelay: "150ms" }} />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-400" style={{ animationDelay: "300ms" }} />
    </span>
  );
}
