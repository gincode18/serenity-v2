import Link from "next/link";
import { Brain, FootprintsIcon as Walk, Users } from "lucide-react";

import { cn } from "@/lib/utils";

const CATEGORIES: Array<{ value: string | null; label: string; Icon?: typeof Brain }> = [
  { value: null, label: "All" },
  { value: "physical", label: "Physical", Icon: Walk },
  { value: "mental", label: "Mental", Icon: Brain },
  { value: "social", label: "Social", Icon: Users },
];

export function CategoryFilter({ current }: { current: string | null }) {
  return (
    <div className="flex flex-wrap gap-2">
      {CATEGORIES.map(({ value, label, Icon }) => {
        const active = (current ?? null) === value;
        const href = value ? `?category=${value}` : "/activities";
        return (
          <Link
            key={label}
            href={href}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors",
              active
                ? "border-emerald-500 bg-emerald-500 text-white"
                : "border-emerald-200 bg-background text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800/40 dark:text-emerald-400 dark:hover:bg-emerald-900/20",
            )}
          >
            {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
            {label}
          </Link>
        );
      })}
    </div>
  );
}
