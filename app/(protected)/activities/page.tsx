import { requireSession } from "@/lib/auth/dal";
import { listActivities, listUserActivities } from "@/lib/db/queries/activities";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ActivityCard } from "@/components/activities/activity-card";
import { CategoryFilter } from "@/components/activities/category-filter";
import { CompleteActivityButton } from "@/components/activities/complete-activity-button";

export const dynamic = "force-dynamic";

const plannedFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
});

export default async function ActivitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const session = await requireSession();
  const { category } = await searchParams;

  const [catalog, planned] = await Promise.all([
    listActivities(category ?? null),
    listUserActivities(session.userId, "planned"),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl text-emerald-800 dark:text-emerald-400">Activities</h1>
        <p className="text-sm text-muted-foreground">
          Plan wellness activities. Mark them complete to track your progress.
        </p>
      </header>

      {planned.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-emerald-700/80 dark:text-emerald-400/80">
            Planned ({planned.length})
          </h2>
          <ul className="flex flex-col gap-3">
            {planned.map((p) => (
              <li key={p.id}>
                <Card className="border-emerald-100 dark:border-emerald-900/40">
                  <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                    <div className="flex flex-col gap-1">
                      <div className="font-medium text-emerald-800 dark:text-emerald-300">
                        {p.activity?.title}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {p.activity?.category ? (
                          <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                            {p.activity.category}
                          </Badge>
                        ) : null}
                        {p.plannedAt ? (
                          <span>planned {plannedFormatter.format(new Date(p.plannedAt))}</span>
                        ) : null}
                        {p.activity?.estimatedDuration ? (
                          <span>· {p.activity.estimatedDuration} min</span>
                        ) : null}
                      </div>
                    </div>
                    <CompleteActivityButton id={p.id} />
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-medium text-emerald-700/80 dark:text-emerald-400/80">
            Catalog ({catalog.length})
          </h2>
          <CategoryFilter current={category ?? null} />
        </div>
        {catalog.length === 0 ? (
          <Card className="border-emerald-100 dark:border-emerald-900/40">
            <CardContent className="py-10 text-center">
              <p className="font-medium text-emerald-700 dark:text-emerald-400">No activities found</p>
              <p className="text-sm text-muted-foreground">Try selecting a different category.</p>
            </CardContent>
          </Card>
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {catalog.map((a, i) => (
              <li key={a.id}>
                <ActivityCard activity={a} index={i} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
