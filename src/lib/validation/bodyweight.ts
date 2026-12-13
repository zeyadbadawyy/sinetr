import { z } from "zod";

export const saveBodyweightSchema = z.object({
  weight: z.number().finite().positive().max(500),
  recordedOn: z.iso.date(),
});

export type SaveBodyweightInput = z.infer<typeof saveBodyweightSchema>;
