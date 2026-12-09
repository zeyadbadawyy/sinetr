"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import {
  sets,
  workoutExercises,
  workoutSessions,
} from "@/lib/db/schema";
import { saveWorkoutSetSchema } from "@/lib/validation";

export async function saveWorkoutSet(input: unknown) {
  const user = await requireUser();
  const values = saveWorkoutSetSchema.parse(input);

  const [session] = await db
    .select()
    .from(workoutSessions)
    .where(eq(workoutSessions.id, values.sessionId))
    .limit(1);

  if (!session || session.profileId !== user.id) {
    throw new Error("Workout session not found.");
  }

  if (session.completedAt) {
    throw new Error("This workout has already been completed.");
  }

  if (!session.programWorkoutId) {
    throw new Error("This workout is not connected to a program day.");
  }

  const [plannedExercise] = await db
    .select({
      exerciseId: workoutExercises.exerciseId,
      targetSets: workoutExercises.targetSets,
    })
    .from(workoutExercises)
    .where(
      and(
        eq(workoutExercises.workoutId, session.programWorkoutId),
        eq(workoutExercises.exerciseId, values.exerciseId),
      ),
    )
    .limit(1);

  if (!plannedExercise) {
    throw new Error("Exercise does not belong to this workout.");
  }

  if (values.setNumber > plannedExercise.targetSets) {
    throw new Error("Invalid set number.");
  }

  const setValues = {
    weight: values.weight || null,
    reps: values.reps,
    rir: values.rir,
    completed: true,
  };

  await db
    .insert(sets)
    .values({
      workoutSessionId: values.sessionId,
      exerciseId: values.exerciseId,
      setNumber: values.setNumber,
      ...setValues,
    })
    .onConflictDoUpdate({
      target: [
        sets.workoutSessionId,
        sets.exerciseId,
        sets.setNumber,
      ],
      set: setValues,
    });

  revalidatePath(`/workout/${values.sessionId}`);
}
