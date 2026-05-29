import { Reveal } from "./reveal";

const STEPS = [
  {
    n: "01",
    title: "Open it. Write what's true today.",
    body: "Title, body, optional location. Save and move on with your morning.",
  },
  {
    n: "02",
    title: "Let the model read between the lines.",
    body: "Summary, mood tags, keywords, places nearby, a song that fits — added quietly in the background.",
  },
  {
    n: "03",
    title: "Come back tomorrow. Patterns add up.",
    body: "The chat already knows what you wrote last week. The dashboard surfaces weeks before you live through them again.",
  },
] as const;

export function HowItWorks() {
  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-24 sm:py-32">
      <Reveal>
        <div className="flex items-baseline gap-5">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-800/80 dark:text-emerald-300/80">
            The shape of it
          </span>
          <span className="h-px flex-1 bg-emerald-900/10 dark:bg-emerald-100/10" />
        </div>
      </Reveal>

      <Reveal delay={0.05}>
        <h2 className="mt-8 max-w-3xl font-[var(--font-serif)] text-[clamp(2rem,5vw,3.75rem)] leading-[1] tracking-[-0.02em] text-stone-900 dark:text-stone-50">
          Three small moves,
          <br />
          <em className="italic text-emerald-800 dark:text-emerald-300">
            repeated
          </em>
          .
        </h2>
      </Reveal>

      <ol className="mt-16 grid grid-cols-1 gap-10 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <Reveal key={step.n} delay={0.08 * (i + 1)}>
            <li className="flex flex-col gap-4">
              <div className="font-mono text-7xl tabular-nums leading-none text-emerald-800/90 dark:text-emerald-300/90">
                {step.n}
              </div>
              <h3 className="max-w-xs font-[var(--font-serif)] text-2xl leading-snug text-stone-900 dark:text-stone-100">
                {step.title}
              </h3>
              <p className="max-w-xs text-[15px] leading-relaxed text-stone-600 dark:text-stone-400">
                {step.body}
              </p>
            </li>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
