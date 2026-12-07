
import { z } from "zod";

export const createTrainingGoalSchema = z
  .object({
    type: z.enum([
      "weekly_workouts",
      "weekly_sets",
      "exercise_strength",
    ]),
    title: z.string().trim().min(1).max(100),
    targetValue: z.number().finite().positive(),
    exerciseId: z.string().uuid().nullable().optional(),
  })
  .superRefine((values, ctx) => {
    if (
      values.type === "weekly_workouts" &&
      (!Number.isInteger(values.targetValue) ||
        values.targetValue > 14)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["targetValue"],
        message: "Weekly workout targets must be between 1 and 14.",
      });
    }

    if (
      values.type === "weekly_sets" &&
      (!Number.isInteger(values.targetValue) ||
        values.targetValue > 500)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["targetValue"],
        message: "Weekly set targets must be between 1 and 500.",
      });
    }

    if (
      values.type === "exercise_strength" &&
      values.targetValue > 1000
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["targetValue"],
        message: "Strength targets cannot exceed 1000 kg.",
      });
    }

    if (
      values.type === "exercise_strength" &&
      !values.exerciseId
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["exerciseId"],
        message: "Select an exercise for this goal.",
      });
    }
  });

export type CreateTrainingGoalInput = z.infer<
  typeof createTrainingGoalSchema
>;
