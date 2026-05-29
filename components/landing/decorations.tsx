// Subtle visual flourishes for the landing page.
//
// `Mark` is a hand-drawn-feeling sprig used as a printer's mark — small,
// emerald, breaks up text blocks without imitating a logo.
//
// `Grain` is a fixed-position SVG noise layer that gives the page a faintly
// printed/paper feel. Sits behind content via -z-10, blends with multiply
// in light mode and softens automatically in dark mode.

export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      >
        <path d="M16 28 V8" />
        <path d="M16 14 C 10 14 7 11 7 6 C 11 6 14 8 16 12" />
        <path d="M16 18 C 22 18 25 15 25 10 C 21 10 18 12 16 16" />
        <path d="M16 22 C 12 22 9.5 20 9 17 C 12.5 17 14.5 18.5 16 21" />
      </g>
    </svg>
  );
}

export function Grain() {
  // Inline SVG noise; data-URL keeps it zero-network-cost. The opacity is
  // very low so it never competes with content — it's there to take the
  // edge off perfectly-flat backgrounds.
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 opacity-[0.18] mix-blend-multiply dark:opacity-[0.08] dark:mix-blend-screen"
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.7'/%3E%3C/svg%3E\")",
        backgroundSize: "200px 200px",
      }}
    />
  );
}

// A simple horizontal rule with a sprig at the center — used between
// editorial sections.
export function FlourishDivider() {
  return (
    <div
      aria-hidden
      className="mx-auto flex w-full max-w-4xl items-center gap-4 px-6 py-12"
    >
      <span className="h-px flex-1 bg-emerald-900/10 dark:bg-emerald-100/10" />
      <Mark className="size-5 text-emerald-700/80 dark:text-emerald-400/80" />
      <span className="h-px flex-1 bg-emerald-900/10 dark:bg-emerald-100/10" />
    </div>
  );
}
