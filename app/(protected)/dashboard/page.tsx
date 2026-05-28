import Link from "next/link";
import { BookOpen, CheckCircle2, Sparkles } from "lucide-react";

import { requireSession } from "@/lib/auth/dal";
import { getDashboardInsights } from "@/lib/db/queries/dashboard";
import { listUserActivities } from "@/lib/db/queries/activities";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { JournalTrendChart } from "@/components/insights/journal-trend-chart";
import { MoodDistributionChart } from "@/components/insights/mood-distribution-chart";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await requireSession();
  const [insights, plannedActivities] = await Promise.all([
    getDashboardInsights(session.userId, 30),
    listUserActivities(session.userId, "planned"),
  ]);

  const username = session.email.split("@")[0];

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl text-emerald-800 dark:text-emerald-400">
          Welcome back, {username}
        </h1>
        <p className="text-sm text-muted-foreground">Your last 30 days</p>
      </header>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat
          icon={<BookOpen className="h-5 w-5 text-emerald-600" />}
          label="Journal entries"
          value={insights.summaryInsights.totalJournals}
        />
        <Stat
          icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
          label="Activities completed"
          value={insights.summaryInsights.totalActivities}
        />
        <Stat
          icon={<Sparkles className="h-5 w-5 text-emerald-600" />}
          label="Activities planned"
          value={plannedActivities.length}
        />
      </section>

      <section className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card className="border-emerald-100 dark:border-emerald-900/40">
          <CardHeader>
            <CardTitle className="font-heading text-emerald-800 dark:text-emerald-300">
              Journaling this month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <JournalTrendChart data={insights.journalTrends} />
          </CardContent>
        </Card>

        <Card className="border-emerald-100 dark:border-emerald-900/40">
          <CardHeader>
            <CardTitle className="font-heading text-emerald-800 dark:text-emerald-300">
              Mood distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <MoodDistributionChart data={insights.summaryInsights.mostCommonMoods} />
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-3">
        <Card className="border-emerald-100 dark:border-emerald-900/40">
          <CardHeader>
            <CardTitle className="font-heading text-emerald-800 dark:text-emerald-300">
              Up next
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {plannedActivities.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing planned. Pick something from activities.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {plannedActivities.slice(0, 4).map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-emerald-100 bg-emerald-50/40 px-3 py-2 text-sm dark:border-emerald-900/40 dark:bg-emerald-900/10"
                  >
                    <span className="font-medium text-emerald-800 dark:text-emerald-300">
                      {p.activity?.title}
                    </span>
                    {p.activity?.category ? (
                      <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                        {p.activity.category}
                      </Badge>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-2 pt-1">
              <Button asChild variant="outline">
                <Link href="/activities">Browse activities</Link>
              </Button>
              <Button asChild className="bg-emerald-600 hover:bg-emerald-700 text-white">
                <Link href="/journal">Write entry</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <Card className="border-emerald-100 dark:border-emerald-900/40">
      <CardContent className="flex items-start gap-3 p-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
          {icon}
        </div>
        <div className="flex flex-col">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="font-heading text-2xl text-emerald-800 dark:text-emerald-300">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
