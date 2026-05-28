import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/dal";
import {
  deleteUserContext,
  getUserContext,
  updateUserContext,
} from "@/lib/db/queries/user-context";
import { userContextUpdateSchema } from "@/lib/validators/user-context";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const row = await getUserContext(id, session.userId);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row);
}

export async function PUT(request: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = userContextUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const information: Record<string, unknown> | undefined =
    parsed.data.information !== undefined || parsed.data.notes !== undefined
      ? { ...(parsed.data.information ?? {}), ...(parsed.data.notes ? { notes: parsed.data.notes } : {}) }
      : undefined;

  const patch = {
    ...(parsed.data.entity_name !== undefined ? { entityName: parsed.data.entity_name } : {}),
    ...(parsed.data.entity_type !== undefined ? { entityType: parsed.data.entity_type } : {}),
    ...(information !== undefined ? { information } : {}),
    ...(parsed.data.relevance_score !== undefined
      ? { relevanceScore: parsed.data.relevance_score }
      : {}),
  };

  const row = await updateUserContext(id, session.userId, patch);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row);
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const ok = await deleteUserContext(id, session.userId);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
