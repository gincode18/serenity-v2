import * as z from "zod";

export const journalCreateSchema = z.object({
  title: z.string().trim().max(200).optional().nullable(),
  content: z.string().trim().min(1, { error: "Content cannot be empty." }),
  location: z
    .object({
      latitude: z.number(),
      longitude: z.number(),
      accuracy: z.number().optional(),
      placeName: z.string().optional(),
    })
    .optional()
    .nullable(),
});

export type JournalCreate = z.infer<typeof journalCreateSchema>;

// Shape Flask sends to our webhook (kept lenient — fields may be missing).
export const flaskWebhookSchema = z.object({
  journal_id: z.string(),
  summary: z.string().optional(),
  predictions: z.array(z.string()).optional(),
  keywords: z.array(z.string()).optional(),
  song: z.string().optional(),
  latest_articles: z.array(z.unknown()).optional(),
  nearby_places: z.array(z.unknown()).optional(),
  sentences: z.array(z.string()).optional(),
});
