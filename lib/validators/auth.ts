import * as z from "zod";

export const credentialsSchema = z.object({
  email: z.email({ error: "Enter a valid email." }).trim().toLowerCase(),
  password: z.string().min(8, { error: "Password must be at least 8 characters." }),
});

export type Credentials = z.infer<typeof credentialsSchema>;
