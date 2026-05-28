import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/dal";
import { getRecommendedActivities } from "@/lib/db/queries/activities";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const raw = request.nextUrl.searchParams.get("mood_tags") ?? "[]";
  let moodTags: string[] = [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) moodTags = parsed.map(String);
  } catch {
    return NextResponse.json({ error: "mood_tags must be a JSON array" }, { status: 400 });
  }

  const recs = await getRecommendedActivities(moodTags);
  return NextResponse.json(recs);
}
