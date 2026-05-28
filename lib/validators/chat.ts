import * as z from "zod";

export const chatPostSchema = z.object({
  chatId: z.string().uuid().optional().nullable(),
  message: z.string().trim().min(1, { error: "Message cannot be empty." }).max(8000),
});
