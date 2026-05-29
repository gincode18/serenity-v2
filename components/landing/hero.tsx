"use client";

import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { ArrowUpRight, Leaf } from "lucide-react";

import { Mark } from "./decorations";

const EASE = [0.16, 1, 0.3, 1] as const;

const STAGGER: Variants = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const RISE: Variants = {
  hidden: { opacity: 0, y: 16 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE } },
};

export function LandingHero() {
  return (
    <motion.section
      initial="hidden"
      animate="shown"
      variants={STAGGER}
      className="relative mx-auto flex w-full max-w-5xl flex-col px-6 pt-28 pb-24 sm:pt-32 sm:pb-32"
    >
      {/* Eyebrow row */}
      <motion.div
        variants={RISE}
        className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-800/80 dark:text-emerald-300/80"
      >
        <Mark className="size-4 text-emerald-700 dark:text-emerald-300" />
        <span>A self-hosted wellness companion</span>
      </motion.div>

      {/* Headline — asymmetric, generous line breaks, italic single word */}
      <motion.h1
        variants={RISE}
        className="mt-10 font-[var(--font-serif)] text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95] tracking-[-0.02em] text-stone-900 dark:text-stone-50"
      >
        A journal that
        <br />
        <em className="font-[var(--font-serif)] not-italic">
          <span className="italic text-emerald-800 dark:text-emerald-300">
            remembers
          </span>
        </em>{" "}
        you.
      </motion.h1>

      {/* Body */}
      <motion.p
        variants={RISE}
        className="mt-10 max-w-xl text-pretty text-lg leading-relaxed text-stone-700 dark:text-stone-300 sm:text-xl"
      >
        Self-hosted. Single user. The model reads your past entries before it
        answers — so when you come back, it already knows what you&apos;re
        carrying.
      </motion.p>

      {/* CTAs */}
      <motion.div variants={RISE} className="mt-12 flex flex-wrap items-center gap-4">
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
      </motion.div>

      {/* Technical badge row */}
      <motion.div
        variants={RISE}
        className="mt-20 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.14em] text-stone-500 dark:text-stone-500"
      >
        <span className="inline-flex items-center gap-1.5">
          <Leaf className="size-3 text-emerald-700/80 dark:text-emerald-400/80" />
          runs on your hardware
        </span>
        <Dot />
        <span>one SQLite file</span>
        <Dot />
        <span>cloudflare tunnel</span>
        <Dot />
        <span>MIT</span>
      </motion.div>
    </motion.section>
  );
}

function Dot() {
  return (
    <span className="inline-block size-1 rounded-full bg-stone-400 dark:bg-stone-600" />
  );
}
