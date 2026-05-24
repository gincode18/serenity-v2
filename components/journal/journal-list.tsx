import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

type JournalListItem = {
  id: string;
  title: string | null;
  content: string;
  summary: string | null;
  moodTags: string[] | null;
  keywords: string[] | null;
  isProcessing: boolean;
  createdAt: Date;
};

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function JournalList({ journals }: { journals: JournalListItem[] }) {
  if (journals.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          No entries yet. Write your first one above.
        </CardContent>
      </Card>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {journals.map((j) => (
        <li key={j.id}>
          <Link href={`/journal/${j.id}`} className="block">
            <Card className="transition-colors hover:bg-muted/40">
              <CardContent className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-muted-foreground">
                    {dateFormatter.format(new Date(j.createdAt))}
                  </span>
                  {j.isProcessing ? (
                    <Badge variant="muted">Processing…</Badge>
                  ) : (j.moodTags?.length ?? 0) > 0 ? (
                    <div className="flex gap-1">
                      {j.moodTags!.slice(0, 3).map((t) => (
                        <Badge key={t} variant="secondary">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </div>
                {j.title ? <h3 className="font-medium">{j.title}</h3> : null}
                <p className="line-clamp-2 text-sm text-muted-foreground">
                  {j.summary ?? j.content}
                </p>
              </CardContent>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}
