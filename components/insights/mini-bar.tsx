export function MiniBar({
  data,
  label,
}: {
  data: Array<{ key: string; value: number }>;
  label?: (key: string) => string;
}) {
  if (data.length === 0) return <p className="text-sm text-muted-foreground">No data yet.</p>;
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="flex flex-col gap-1">
      {data.map((d) => (
        <li key={d.key} className="grid grid-cols-[minmax(0,5rem)_1fr_2rem] items-center gap-2 text-sm">
          <span className="truncate text-muted-foreground">{label ? label(d.key) : d.key}</span>
          <div className="h-2 rounded bg-muted">
            <div
              className="h-2 rounded bg-primary"
              style={{ width: `${Math.round((d.value / max) * 100)}%` }}
            />
          </div>
          <span className="text-right tabular-nums text-muted-foreground">{d.value}</span>
        </li>
      ))}
    </ul>
  );
}
