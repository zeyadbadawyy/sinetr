
import { z } from "zod";

export const updateProgramSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Program name is required.")
    .max(100, "Program name is too long."),
  description: z
    .string()
    .trim()
    .max(1000, "Program description is too long.")
    .nullable()
    .transform((value) => value || null),
});

export const workoutDayNameSchema = z
  .string()
  .trim()
  .min(1, "Workout day name is required.")
  .max(100, "Workout day name is too long.");

export const exerciseIdSchema = z.string().uuid();

export const updateWorkoutExerciseSchema = z
  .object({
    targetSets: z.number().finite().int().min(1, "Sets must be at least 1."),
    targetRepsMin: z
      .number()
      .finite()
      .int()
      .min(1, "Minimum reps must be at least 1.")
      .nullable(),
    targetRepsMax: z
      .number()
      .finite()
      .int()
      .min(1, "Maximum reps must be at least 1.")
      .nullable(),
    restSeconds: z
      .number()
      .finite()
      .int()
      .min(0, "Rest cannot be negative.")
      .nullable(),
  })
  .superRefine((values, ctx) => {
    if (
      values.targetRepsMin !== null &&
      values.targetRepsMax !== null &&
      values.targetRepsMax < values.targetRepsMin
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["targetRepsMax"],
        message: "Maximum reps cannot be below minimum reps.",
      });
    }
  });

export const moveDirectionSchema = z.enum(["up", "down"]);

export type UpdateProgramInput = z.infer<
  typeof updateProgramSchema
>;

export type UpdateWorkoutExerciseInput = z.infer<
  typeof updateWorkoutExerciseSchema
>;
