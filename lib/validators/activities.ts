import * as z from "zod";

export const userActivityStatusSchema = z.enum(["planned", "in_progress", "completed", "skipped"]);

export const userActivityCreateSchema = z.object({
  activity_id: z.string().uuid(),
  status: userActivityStatusSchema,
  notes: z.string().trim().max(1000).optional().nullable(),
  planned_at: z.iso.datetime().optional().nullable(),
});

export const userActivityPatchSchema = z.object({
  status: userActivityStatusSchema.optional(),
  notes: z.string().trim().max(1000).optional().nullable(),
  planned_at: z.iso.datetime().optional().nullable(),
  completed_at: z.iso.datetime().optional().nullable(),
  difficulty_rating: z.number().int().min(1).max(5).optional().nullable(),
  reflection: z.string().trim().max(2000).optional().nullable(),
});

export const moodFeedbackCreateSchema = z.object({
  moodTag: z.string().trim().min(1).max(50),
  accuracyRating: z.number().int().min(1).max(5),
  feedbackComment: z.string().trim().max(1000).optional().nullable(),
});
