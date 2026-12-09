import { z } from "zod";

import { positiveInteger } from "./common";

export const saveWorkoutSetSchema = z.object({
  sessionId: z.string().uuid(),
  exerciseId: z.string().uuid(),
  setNumber: positiveInteger,
  weight: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^\d+(\.\d{1,2})?$/.test(value),
      "Weight must have at most 2 decimal places.",
    )
    .refine(
      (value) =>
        value === "" ||
        (Number.isFinite(Number(value)) &&
          Number(value) >= 0 &&
          Number(value) <= 999999.99),
      "Invalid weight.",
    ),
  reps: z.number().finite().int().min(0, "Invalid reps.").nullable(),
  // Reps in reserve: 0 means no additional reps were possible.
  rir: z.number().finite().int().min(0).max(5).nullable(),
});

export type SaveWorkoutSetInput = z.infer<
  typeof saveWorkoutSetSchema
>;
