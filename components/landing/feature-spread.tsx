import { type ReactNode } from "react";

import { Reveal } from "./reveal";
import { cn } from "@/lib/utils";

export type SpreadProps = {
  number: string;
  kicker: string;
  title: ReactNode;
  body: ReactNode;
  visual: ReactNode;
  flip?: boolean;
};

/**
 * Editorial spread: alternating left/right with a large monospace number,
 * a kicker label, a serif title, body copy, and a stylized visual.
 */
export function FeatureSpread({ number, kicker, title, body, visual, flip = false }: SpreadProps) {
  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-20 sm:py-28">
      <div
        className={cn(
          "grid grid-cols-1 items-start gap-10 lg:gap-16",
          flip ? "lg:grid-cols-[1fr_1.1fr]" : "lg:grid-cols-[1.1fr_1fr]",
        )}
      >
        {/* TEXT COLUMN */}
        <div className={cn("flex flex-col gap-6", flip && "lg:order-2 lg:pl-8")}>
          <Reveal>
            <div className="flex items-baseline gap-5">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-800/80 dark:text-emerald-300/80">
                {kicker}
              </span>
              <span className="h-px flex-1 bg-emerald-900/10 dark:bg-emerald-100/10" />
              <span
                aria-hidden
                className="font-mono text-[11px] tabular-nums text-stone-400 dark:text-stone-600"
              >
                {number}
              </span>
            </div>
          </Reveal>

          <Reveal delay={0.05}>
            <h2 className="font-[var(--font-serif)] text-[clamp(2rem,4.5vw,3.5rem)] leading-[1] tracking-[-0.02em] text-stone-900 dark:text-stone-50">
              {title}
            </h2>
          </Reveal>

          <Reveal delay={0.1}>
            <p className="max-w-prose text-base leading-relaxed text-stone-700 dark:text-stone-300 sm:text-lg">
              {body}
            </p>
          </Reveal>
        </div>

        {/* VISUAL COLUMN */}
        <Reveal
          delay={0.15}
          className={cn(
            "flex w-full justify-center",
            flip ? "lg:order-1 lg:justify-start" : "lg:justify-end",
          )}
        >
          <div className="w-full max-w-md">{visual}</div>
        </Reveal>
      </div>
    </section>
  );
}
