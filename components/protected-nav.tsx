"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  LayoutDashboard,
  MessageSquare,
  NotebookPen,
  User,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { LogoutButton } from "@/components/auth/logout-button";

const NAV = [
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/journal", label: "Journal", Icon: NotebookPen },
  { href: "/chat", label: "Chat", Icon: MessageSquare },
  { href: "/activities", label: "Activities", Icon: Activity },
  { href: "/insights", label: "Insights", Icon: BarChart3 },
  { href: "/profile", label: "Profile", Icon: User },
];

export function ProtectedNav({ email }: { email: string }) {
  const pathname = usePathname();
  return (
    <header className="border-b border-emerald-100 bg-background/95 backdrop-blur dark:border-emerald-900/40">
      <nav className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-1">
          <Link
            href="/dashboard"
            className="mr-3 font-heading text-base font-semibold text-emerald-700 dark:text-emerald-400"
          >
            Serenity
          </Link>
          <ul className="flex items-center gap-0.5">
            {NAV.map(({ href, label, Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition-colors",
                      active
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
                        : "text-muted-foreground hover:bg-emerald-50 hover:text-emerald-800 dark:hover:bg-emerald-900/20 dark:hover:text-emerald-300",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="hidden sm:inline">{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-muted-foreground sm:inline">{email}</span>
          <LogoutButton />
        </div>
      </nav>
    </header>
  );
}
