import { Mark } from "./decorations";

export function LandingFooter() {
  return (
    <footer className="border-t border-emerald-900/10 dark:border-emerald-100/10">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-6 px-6 py-10 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <Mark className="size-4 text-emerald-700/80 dark:text-emerald-400/80" />
          <span className="font-[var(--font-serif)] text-base italic text-stone-700 dark:text-stone-300">
            Serenity
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-stone-500">
            · self-hosted
          </span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-stone-500">
          Yours, on your hardware
        </span>
      </div>
    </footer>
  );
}
