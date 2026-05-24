import { NextResponse } from "next/server";
import { db, schema } from "@/lib/db/client";
import { eq } from "drizzle-orm";
import { credentialsSchema } from "@/lib/validators/auth";
import { hashPassword } from "@/lib/auth/password";
import { isEmailAllowed } from "@/lib/auth/allowlist";
import { createSession } from "@/lib/auth/session";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = credentialsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { email, password } = parsed.data;

  if (!isEmailAllowed(email)) {
    return NextResponse.json(
      { error: "This email is not on the allowlist. Ask the admin to add it." },
      { status: 403 },
    );
  }

  const existing = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);
  const [user] = await db
    .insert(schema.users)
    .values({ email, passwordHash })
    .returning({ id: schema.users.id, email: schema.users.email });

  await createSession(user.id, user.email);
  return NextResponse.json({ user });
}
