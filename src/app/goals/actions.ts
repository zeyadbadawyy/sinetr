
"use server";

import { and, eq, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import {
  exercises,
  trainingGoals,
} from "@/lib/db/schema";
import { syncTrainingGoalCompletion } from "@/lib/db/queries/training-goals";
import {
  createTrainingGoalSchema,
  type CreateTrainingGoalInput,
} from "@/lib/validation";

async function validateExercise(
  exerciseId: string | null | undefined,
  profileId: string,
) {
  if (!exerciseId) {
    throw new Error("Select an exercise.");
  }

  const [exercise] = await db
    .select({ id: exercises.id })
    .from(exercises)
    .where(
      and(
        eq(exercises.id, exerciseId),
        eq(exercises.category, "strength"),
        or(
          eq(exercises.isPublic, true),
          eq(exercises.createdBy, profileId),
        ),
      ),
    )
    .limit(1);

  if (!exercise) {
    throw new Error("Exercise not found or unavailable.");
  }
}

export async function createTrainingGoal(
  values: CreateTrainingGoalInput,
) {
  const user = await requireUser();

  const validated = createTrainingGoalSchema.parse(values);

  if (validated.type === "exercise_strength") {
    await validateExercise(validated.exerciseId, user.id);
  }

  await db.insert(trainingGoals).values({
    profileId: user.id,
    type: validated.type,
    title: validated.title,
    targetValue: String(validated.targetValue),
    exerciseId:
      validated.type === "exercise_strength"
        ? validated.exerciseId!
        : null,
  });

  await syncTrainingGoalCompletion(user.id);

  revalidatePath("/goals");
}

export async function updateTrainingGoal(
  goalId: string,
  values: Omit<CreateTrainingGoalInput, "type">,
) {
  const user = await requireUser();

  const [goal] = await db
    .select({
      id: trainingGoals.id,
      type: trainingGoals.type,
      targetValue: trainingGoals.targetValue,
      exerciseId: trainingGoals.exerciseId,
    })
    .from(trainingGoals)
    .where(
      and(
        eq(trainingGoals.id, goalId),
        eq(trainingGoals.profileId, user.id),
        eq(trainingGoals.isActive, true),
      ),
    )
    .limit(1);

  if (!goal) {
    throw new Error("Goal not found.");
  }

  const validated = createTrainingGoalSchema.parse({
    ...values,
    type: goal.type,
  });

  if (validated.type === "exercise_strength") {
    await validateExercise(validated.exerciseId, user.id);
  }

  const definitionChanged =
    Number(goal.targetValue) !== validated.targetValue ||
    (goal.exerciseId ?? null) !== (validated.exerciseId ?? null);

  await db
    .update(trainingGoals)
    .set({
      title: validated.title,
      targetValue: String(validated.targetValue),
      exerciseId:
        validated.type === "exercise_strength"
          ? validated.exerciseId!
          : null,
      ...(definitionChanged
        ? { completedAt: null }
        : {}),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(trainingGoals.id, goalId),
        eq(trainingGoals.profileId, user.id),
      ),
    );

  await syncTrainingGoalCompletion(user.id);

  revalidatePath("/goals");
}

export async function archiveTrainingGoal(goalId: string) {
  const user = await requireUser();

  const [goal] = await db
    .select({ id: trainingGoals.id })
    .from(trainingGoals)
    .where(
      and(
        eq(trainingGoals.id, goalId),
        eq(trainingGoals.profileId, user.id),
        eq(trainingGoals.isActive, true),
      ),
    )
    .limit(1);

  if (!goal) {
    throw new Error("Goal not found.");
  }

  await db
    .update(trainingGoals)
    .set({
      isActive: false,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(trainingGoals.id, goalId),
        eq(trainingGoals.profileId, user.id),
      ),
    );

  revalidatePath("/goals");
}

export async function restoreTrainingGoal(goalId: string) {
  const user = await requireUser();

  const [goal] = await db
    .select({ id: trainingGoals.id })
    .from(trainingGoals)
    .where(
      and(
        eq(trainingGoals.id, goalId),
        eq(trainingGoals.profileId, user.id),
        eq(trainingGoals.isActive, false),
      ),
    )
    .limit(1);

  if (!goal) {
    throw new Error("Archived goal not found.");
  }

  await db
    .update(trainingGoals)
    .set({
      isActive: true,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(trainingGoals.id, goalId),
        eq(trainingGoals.profileId, user.id),
        eq(trainingGoals.isActive, false),
      ),
    );

  await syncTrainingGoalCompletion(user.id);

  revalidatePath("/goals");
}
