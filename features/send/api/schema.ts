import { z } from "zod";

const recentSchema = z.object({
  username: z.string().min(1),
  firstName: z.string().min(1),
});

export const recentsSchema = z.array(recentSchema);

export type Recent = z.infer<typeof recentSchema>;
