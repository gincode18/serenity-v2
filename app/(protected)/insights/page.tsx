import { requireSession } from "@/lib/auth/dal";
import { getDashboardInsights } from "@/lib/db/queries/dashboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { JournalTrendChart } from "@/components/insights/journal-trend-chart";
import { ActivityTrendChart } from "@/components/insights/activity-trend-chart";
import { MoodDistributionChart } from "@/components/insights/mood-distribution-chart";

export const dynamic = "force-dynamic";

export default async function InsightsPage() {
  const session = await requireSession();
  const insights = await getDashboardInsights(session.userId, 90);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl text-emerald-800 dark:text-emerald-400">Insights</h1>
        <p className="text-sm text-muted-foreground">Weekly trends · last 90 days</p>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="border-emerald-100 dark:border-emerald-900/40">
          <CardHeader>
            <CardTitle className="font-heading text-emerald-800 dark:text-emerald-300">
              Journaling
            </CardTitle>
            <CardDescription>Entries per week</CardDescription>
          </CardHeader>
          <CardContent>
            <JournalTrendChart data={insights.journalTrends} />
          </CardContent>
        </Card>

        <Card className="border-emerald-100 dark:border-emerald-900/40">
          <CardHeader>
            <CardTitle className="font-heading text-emerald-800 dark:text-emerald-300">
              Activities
            </CardTitle>
            <CardDescription>Completed per week, by category</CardDescription>
          </CardHeader>
          <CardContent>
            <ActivityTrendChart data={insights.activityTrends} />
          </CardContent>
        </Card>
      </div>

      <Card className="border-emerald-100 dark:border-emerald-900/40">
        <CardHeader>
          <CardTitle className="font-heading text-emerald-800 dark:text-emerald-300">
            Most common moods
          </CardTitle>
          <CardDescription>Distribution across all journal entries</CardDescription>
        </CardHeader>
        <CardContent>
          <MoodDistributionChart data={insights.summaryInsights.mostCommonMoods} />
        </CardContent>
      </Card>
    </main>
  );
}
