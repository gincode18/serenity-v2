import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/dal";
import { createUserContext, listUserContext } from "@/lib/db/queries/user-context";
import { userContextCreateSchema } from "@/lib/validators/user-context";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const query = request.nextUrl.searchParams.get("q");
  const rows = await listUserContext(session.userId, query);
  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = userContextCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  // `notes` is a UI convenience — fold it into the information JSON.
  const information: Record<string, unknown> = { ...(parsed.data.information ?? {}) };
  if (parsed.data.notes) information.notes = parsed.data.notes;

  const row = await createUserContext({
    userId: session.userId,
    entityName: parsed.data.entity_name,
    entityType: parsed.data.entity_type,
    information,
    relevanceScore: parsed.data.relevance_score ?? null,
  });
  return NextResponse.json(row);
}
