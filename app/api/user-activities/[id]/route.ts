import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/dal";
import { updateUserActivity } from "@/lib/db/queries/activities";
import { userActivityPatchSchema } from "@/lib/validators/activities";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = userActivityPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const patch = {
    ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
    ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
    ...(parsed.data.reflection !== undefined ? { reflection: parsed.data.reflection } : {}),
    ...(parsed.data.difficulty_rating !== undefined
      ? { difficultyRating: parsed.data.difficulty_rating }
      : {}),
    ...(parsed.data.planned_at !== undefined
      ? { plannedAt: parsed.data.planned_at ? new Date(parsed.data.planned_at) : null }
      : {}),
    ...(parsed.data.completed_at !== undefined
      ? { completedAt: parsed.data.completed_at ? new Date(parsed.data.completed_at) : null }
      : {}),
  };

  const { updated, foreign } = await updateUserActivity(id, session.userId, patch);
  if (updated) return NextResponse.json({ ok: true });
  if (foreign) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
