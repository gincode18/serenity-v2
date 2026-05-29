import Link from "next/link";

import { Mark } from "./decorations";

export function LandingTopNav() {
  return (
    <header className="absolute inset-x-0 top-0 z-10">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 pt-8 sm:pt-10">
        {/* Wordmark — serif italic for character, mark on the left */}
        <Link href="/" className="flex items-center gap-2.5">
          <Mark className="size-5 text-emerald-700 dark:text-emerald-300" />
          <span className="font-[var(--font-serif)] text-xl italic text-stone-900 dark:text-stone-50">
            Serenity
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          <Link
            href="/login"
            className="rounded-full px-4 py-2 text-sm text-stone-700 transition-colors hover:bg-emerald-900/5 dark:text-stone-300 dark:hover:bg-emerald-100/5"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="rounded-full bg-emerald-800 px-4 py-2 text-sm font-medium text-emerald-50 transition-colors hover:bg-emerald-900 dark:bg-emerald-500 dark:text-stone-950 dark:hover:bg-emerald-400"
          >
            Begin
          </Link>
        </nav>
      </div>
    </header>
  );
}
