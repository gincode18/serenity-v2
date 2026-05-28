"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const weekFormatter = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

export function ActivityTrendChart({
  data,
}: {
  data: Array<{
    week: string;
    completedActivities: number;
    activityTypes: { physical: number; mental: number; social: number };
  }>;
}) {
  if (data.length === 0) {
    return <p className="text-sm text-muted-foreground">No activities completed in this period.</p>;
  }

  const chartData = data.map((d) => ({
    label: weekFormatter.format(new Date(d.week)),
    physical: d.activityTypes.physical,
    mental: d.activityTypes.mental,
    social: d.activityTypes.social,
  }));

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(0 0% 90%)" />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(0 0% 60%)" />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="hsl(0 0% 60%)" width={32} />
          <Tooltip
            contentStyle={{
              border: "1px solid hsl(0 0% 90%)",
              borderRadius: 8,
              fontSize: 12,
            }}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="physical" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
          <Bar dataKey="mental" stackId="a" fill="#34d399" />
          <Bar dataKey="social" stackId="a" fill="#6ee7b7" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
