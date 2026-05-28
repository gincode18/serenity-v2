import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/dal";
import { getDashboardInsights } from "@/lib/db/queries/dashboard";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const daysBack = Number(request.nextUrl.searchParams.get("daysBack") ?? 90);
  const insights = await getDashboardInsights(
    session.userId,
    Number.isFinite(daysBack) && daysBack > 0 ? Math.min(daysBack, 365) : 90,
  );
  return NextResponse.json(insights);
}
