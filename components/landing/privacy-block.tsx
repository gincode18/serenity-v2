import { Database, Eye, Lock, Wifi } from "lucide-react";

import { Reveal } from "./reveal";

const FACTS = [
  { Icon: Lock, label: "No telemetry" },
  { Icon: Wifi, label: "No cloud sync" },
  { Icon: Eye, label: "No third-party tracking" },
  { Icon: Database, label: "One SQLite file" },
] as const;

export function PrivacyBlock() {
  return (
    <section className="relative">
      <div className="mx-auto w-full max-w-6xl px-6 py-28 sm:py-36">
        <Reveal>
          <div className="flex items-baseline gap-5">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-800/80 dark:text-emerald-300/80">
              On the box you control
            </span>
            <span className="h-px flex-1 bg-emerald-900/10 dark:bg-emerald-100/10" />
          </div>
        </Reveal>

        <Reveal delay={0.05}>
          <h2 className="mt-10 max-w-4xl font-[var(--font-serif)] text-[clamp(2.25rem,6vw,5rem)] leading-[0.95] tracking-[-0.02em] text-stone-900 dark:text-stone-50">
            Your data lives
            <br />
            in <em className="italic text-emerald-800 dark:text-emerald-300">
              one file
            </em>
            .
            <br />
            On your hardware.
            <br />
            Nowhere else.
          </h2>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[1.3fr_1fr]">
          <Reveal delay={0.1}>
            <p className="max-w-xl text-pretty text-lg leading-relaxed text-stone-700 dark:text-stone-300">
              Serenity runs as a single Next.js process on a box you control —
              a Raspberry Pi, an old laptop, a VPS, anywhere. The database is
              one SQLite file you can copy, back up, or delete in a single
              command.
            </p>
          </Reveal>

          {/* Code-block-style callout showing the actual data path */}
          <Reveal delay={0.15}>
            <div className="rounded-xl border border-emerald-900/15 bg-stone-100/80 p-5 backdrop-blur dark:border-emerald-100/15 dark:bg-stone-900/70">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-stone-500">
                Everything you&apos;ve ever written
              </div>
              <div className="mt-3 flex items-center gap-3 font-mono text-base text-emerald-900 dark:text-emerald-200">
                <span className="text-stone-400 dark:text-stone-500">$</span>
                <span>data/serenity.db</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-[11px] text-stone-500">
                <span>users</span>
                <span>journals + vec0</span>
                <span>chats</span>
                <span>chat_messages</span>
                <span>activities</span>
                <span>user_context</span>
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.2}>
          <ul className="mt-16 grid grid-cols-2 gap-4 md:grid-cols-4">
            {FACTS.map(({ Icon, label }) => (
              <li
                key={label}
                className="flex items-center gap-2 border-t border-emerald-900/10 pt-4 dark:border-emerald-100/10"
              >
                <Icon className="size-4 text-emerald-700 dark:text-emerald-400" />
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-stone-700 dark:text-stone-300">
                  {label}
                </span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
