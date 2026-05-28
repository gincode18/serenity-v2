import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/dal";
import {
  createUserActivity,
  listUserActivities,
} from "@/lib/db/queries/activities";
import { userActivityCreateSchema } from "@/lib/validators/activities";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const status = request.nextUrl.searchParams.get("status");
  const rows = await listUserActivities(session.userId, status);
  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = userActivityCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const row = await createUserActivity({
    userId: session.userId,
    activityId: parsed.data.activity_id,
    status: parsed.data.status,
    notes: parsed.data.notes ?? null,
    plannedAt: parsed.data.planned_at ? new Date(parsed.data.planned_at) : null,
  });
  return NextResponse.json(row);
}
