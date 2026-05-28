"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const weekFormatter = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

export function JournalTrendChart({
  data,
}: {
  data: Array<{ week: string; journalCount: number }>;
}) {
  if (data.length === 0) {
    return <p className="text-sm text-muted-foreground">No entries yet in this period.</p>;
  }

  const chartData = data.map((d) => ({
    label: weekFormatter.format(new Date(d.week)),
    count: d.journalCount,
  }));

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="emerald-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity={0.4} />
              <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(0 0% 90%)" />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(0 0% 60%)" />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="hsl(0 0% 60%)" width={32} />
          <Tooltip
            contentStyle={{
              border: "1px solid hsl(0 0% 90%)",
              borderRadius: 8,
              fontSize: 12,
            }}
            labelStyle={{ color: "hsl(0 0% 30%)" }}
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke="#059669"
            strokeWidth={2}
            fill="url(#emerald-gradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
