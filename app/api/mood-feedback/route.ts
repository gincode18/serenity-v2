import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/dal";
import { createMoodFeedback } from "@/lib/db/queries/activities";
import { moodFeedbackCreateSchema } from "@/lib/validators/activities";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = moodFeedbackCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const row = await createMoodFeedback({
    userId: session.userId,
    moodTag: parsed.data.moodTag,
    accuracyRating: parsed.data.accuracyRating,
    feedbackComment: parsed.data.feedbackComment,
  });
  return NextResponse.json(row);
}
