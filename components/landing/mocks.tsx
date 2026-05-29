import { Calendar, Leaf, Sparkles, Tag } from "lucide-react";

// Tiny, stylized previews of the actual app surfaces. They evoke the
// product without pretending to be screenshots. Each carries a slight
// rotation so the page feels composed by a hand, not a grid.

export function MockJournal() {
  return (
    <div className="relative rotate-[-1.5deg]">
      {/* paper shadow */}
      <div className="absolute -inset-1.5 -z-10 rounded-2xl bg-emerald-900/[0.04] blur-md dark:bg-emerald-100/[0.04]" />
      <div className="rounded-2xl border border-emerald-900/10 bg-stone-50 p-5 shadow-[0_1px_0_0_rgb(6_78_59_/_0.06)] dark:border-emerald-100/10 dark:bg-stone-900">
        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-stone-500 dark:text-stone-400">
          <Calendar className="size-3 text-emerald-700 dark:text-emerald-400" />
          Today · 9:14
        </div>
        <h3 className="mt-3 font-[var(--font-serif)] text-xl text-stone-900 dark:text-stone-100">
          Coffee shop morning
        </h3>
        <p className="mt-2 text-[13px] leading-relaxed text-stone-600 dark:text-stone-400">
          Spent the morning at the cafe near my apartment, reading a book about
          mindfulness…
        </p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {["peaceful", "grateful", "content"].map((m) => (
            <span
              key={m}
              className="rounded-full bg-emerald-100/70 px-2.5 py-0.5 text-[11px] text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-200"
            >
              {m}
            </span>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-3 text-[11px] text-stone-500 dark:text-stone-500">
          {["cafe", "mindfulness", "reading"].map((k) => (
            <span key={k} className="inline-flex items-center gap-1">
              <Tag className="size-3 text-emerald-700/70 dark:text-emerald-400/70" />
              {k}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MockChat() {
  return (
    <div className="relative rotate-[1deg]">
      <div className="absolute -inset-1.5 -z-10 rounded-2xl bg-emerald-900/[0.04] blur-md dark:bg-emerald-100/[0.04]" />
      <div className="flex flex-col gap-3 rounded-2xl border border-emerald-900/10 bg-stone-50 p-5 dark:border-emerald-100/10 dark:bg-stone-900">
        {/* user bubble */}
        <div className="ml-8 self-end rounded-2xl rounded-br-md bg-emerald-800 px-4 py-2.5 text-[13px] leading-relaxed text-emerald-50 dark:bg-emerald-500 dark:text-stone-950">
          had a rough day with my sister
        </div>
        {/* assistant bubble */}
        <div className="flex items-start gap-2">
          <div className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40">
            <Sparkles className="size-3.5 text-emerald-700 dark:text-emerald-300" />
          </div>
          <div className="rounded-2xl rounded-bl-md border border-emerald-900/10 bg-white px-4 py-2.5 text-[13px] leading-relaxed text-stone-700 dark:border-emerald-100/10 dark:bg-stone-950 dark:text-stone-300">
            Lisa stuff again? I remember last month you wrote about feeling
            stuck after her visit. Want to walk through what happened, or would
            a short meditation help first?
          </div>
        </div>
      </div>
    </div>
  );
}

export function MockChart() {
  return (
    <div className="relative rotate-[-0.7deg]">
      <div className="absolute -inset-1.5 -z-10 rounded-2xl bg-emerald-900/[0.04] blur-md dark:bg-emerald-100/[0.04]" />
      <div className="rounded-2xl border border-emerald-900/10 bg-stone-50 p-5 dark:border-emerald-100/10 dark:bg-stone-900">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-[var(--font-serif)] text-lg text-stone-900 dark:text-stone-100">
            This month
          </h3>
          <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
            last 30 days
          </span>
        </div>
        <svg viewBox="0 0 240 80" className="block w-full">
          <defs>
            <linearGradient id="hill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.32" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g className="text-emerald-700 dark:text-emerald-400">
            <path
              d="M0 60 C 20 55, 40 30, 60 38 S 100 70, 120 50 S 160 18, 180 28 S 220 60, 240 38 L 240 80 L 0 80 Z"
              fill="url(#hill)"
            />
            <path
              d="M0 60 C 20 55, 40 30, 60 38 S 100 70, 120 50 S 160 18, 180 28 S 220 60, 240 38"
              stroke="currentColor"
              strokeWidth="1.5"
              fill="none"
            />
          </g>
        </svg>
        <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500">
          <div>
            <div className="text-stone-900 dark:text-stone-200">21</div>
            <div>entries</div>
          </div>
          <div>
            <div className="text-stone-900 dark:text-stone-200">peaceful</div>
            <div>top mood</div>
          </div>
          <div>
            <div className="text-stone-900 dark:text-stone-200">14</div>
            <div>activities</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MockActivity() {
  return (
    <div className="relative rotate-[0.8deg]">
      <div className="absolute -inset-1.5 -z-10 rounded-2xl bg-emerald-900/[0.04] blur-md dark:bg-emerald-100/[0.04]" />
      <div className="rounded-2xl border border-emerald-900/10 bg-stone-50 p-5 dark:border-emerald-100/10 dark:bg-stone-900">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200">
            <Leaf className="size-3" />
            mental
          </span>
          <span className="rounded-full border border-emerald-900/15 px-2.5 py-0.5 text-[11px] text-stone-600 dark:border-emerald-100/20 dark:text-stone-400">
            beginner
          </span>
        </div>
        <h3 className="mt-3 font-[var(--font-serif)] text-xl text-stone-900 dark:text-stone-100">
          Meditation
        </h3>
        <p className="mt-1 text-[13px] leading-relaxed text-stone-600 dark:text-stone-400">
          A mindful practice to reduce stress and increase awareness.
        </p>
        <div className="mt-4 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500">
            ~15 min · for: anxious, stressed
          </span>
          <span className="rounded-md bg-emerald-800 px-3 py-1 text-[11px] font-medium text-emerald-50 dark:bg-emerald-500 dark:text-stone-950">
            Plan it
          </span>
        </div>
      </div>
    </div>
  );
}
