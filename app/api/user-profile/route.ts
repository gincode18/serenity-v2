import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/dal";
import { getUserProfile, upsertUserProfile } from "@/lib/db/queries/user-profile";
import { userProfileUpsertSchema } from "@/lib/validators/user-profile";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const profile = await getUserProfile(session.userId);
  return NextResponse.json({ profile });
}

export async function PUT(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = userProfileUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const d = parsed.data;
  const profile = await upsertUserProfile(session.userId, {
    ...(d.display_name !== undefined ? { displayName: d.display_name } : {}),
    ...(d.bio !== undefined ? { bio: d.bio } : {}),
    ...(d.interests !== undefined ? { interests: d.interests } : {}),
    ...(d.profile_picture_url !== undefined
      ? { profilePictureUrl: d.profile_picture_url || null }
      : {}),
    ...(d.is_discoverable !== undefined ? { isDiscoverable: d.is_discoverable } : {}),
    ...(d.shared_mood_data !== undefined ? { sharedMoodData: d.shared_mood_data } : {}),
    ...(d.shared_activity_data !== undefined
      ? { sharedActivityData: d.shared_activity_data }
      : {}),
    ...(d.shared_context_data !== undefined
      ? { sharedContextData: d.shared_context_data }
      : {}),
    ...(d.connection_preferences !== undefined
      ? { connectionPreferences: d.connection_preferences }
      : {}),
  });
  return NextResponse.json({ profile });
}
