import * as z from "zod";

export const userContextCreateSchema = z.object({
  entity_name: z.string().trim().min(1).max(200),
  entity_type: z.string().trim().min(1).max(100),
  information: z.record(z.string(), z.unknown()).optional(),
  notes: z.string().trim().max(2000).optional(),
  relevance_score: z.number().min(0).max(1).optional(),
});

export const userContextUpdateSchema = userContextCreateSchema.partial();

export type UserContextCreate = z.infer<typeof userContextCreateSchema>;
