import * as z from "zod";

export const connectionPreferencesSchema = z
  .object({
    mood_match_weight: z.number().min(0).max(1),
    activity_match_weight: z.number().min(0).max(1),
    context_match_weight: z.number().min(0).max(1),
  })
  .refine(
    (v) =>
      Math.abs(v.mood_match_weight + v.activity_match_weight + v.context_match_weight - 1) <
      0.01,
    { error: "Weights must sum to 1" },
  );

export const userProfileUpsertSchema = z.object({
  display_name: z.string().trim().min(1).max(80).optional().nullable(),
  bio: z.string().trim().max(500).optional().nullable(),
  interests: z.array(z.string().trim().min(1).max(40)).max(20).optional().nullable(),
  profile_picture_url: z.url().or(z.literal("")).optional().nullable(),
  is_discoverable: z.boolean().optional(),
  shared_mood_data: z.boolean().optional(),
  shared_activity_data: z.boolean().optional(),
  shared_context_data: z.boolean().optional(),
  connection_preferences: connectionPreferencesSchema.optional(),
});

export type UserProfileUpsert = z.infer<typeof userProfileUpsertSchema>;
