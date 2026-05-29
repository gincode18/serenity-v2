import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { Reveal } from "./reveal";
import { Mark } from "./decorations";

export function FinalCta() {
  return (
    <section className="relative">
      <div className="mx-auto w-full max-w-4xl px-6 py-28 text-center sm:py-36">
        <Reveal>
          <Mark className="mx-auto size-8 text-emerald-700 dark:text-emerald-300" />
        </Reveal>

        <Reveal delay={0.05}>
          <h2 className="mt-10 font-[var(--font-serif)] text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.95] tracking-[-0.02em] text-stone-900 dark:text-stone-50">
            Start your{" "}
            <em className="italic text-emerald-800 dark:text-emerald-300">
              first
            </em>{" "}
            entry.
          </h2>
        </Reveal>

        <Reveal delay={0.1}>
          <p className="mx-auto mt-6 max-w-md text-pretty text-lg leading-relaxed text-stone-700 dark:text-stone-300">
            Five minutes. One small thing that&apos;s true today.
          </p>
        </Reveal>

        <Reveal delay={0.15}>
          <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/register"
              className="group inline-flex items-center gap-2 rounded-full bg-emerald-800 px-7 py-3.5 text-base font-medium text-emerald-50 transition-all hover:bg-emerald-900 dark:bg-emerald-500 dark:text-stone-950 dark:hover:bg-emerald-400"
            >
              Begin
              <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-emerald-900/15 px-7 py-3.5 text-base font-medium text-stone-800 transition-colors hover:bg-emerald-900/5 dark:border-emerald-100/15 dark:text-stone-100 dark:hover:bg-emerald-100/5"
            >
              Sign in
            </Link>
          </div>
        </Reveal>

        <Reveal delay={0.2}>
          <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.14em] text-stone-500">
            Registration is allowlisted
          </p>
        </Reveal>
      </div>
    </section>
  );
}
