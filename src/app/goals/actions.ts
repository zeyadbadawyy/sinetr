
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

type GoalType =
  | "weekly_workouts"
  | "weekly_sets"
  | "exercise_strength";

type GoalValues = {
  type: GoalType;
  title: string;
  targetValue: number;
  exerciseId?: string | null;
};

function validateValues(values: GoalValues) {
  const title = values.title.trim();

  if (!title) {
    throw new Error("Goal title is required.");
  }

  if (title.length > 100) {
    throw new Error("Goal title cannot exceed 100 characters.");
  }

  if (
    !Number.isFinite(values.targetValue) ||
    values.targetValue <= 0
  ) {
    throw new Error("Enter a valid target.");
  }

  if (values.type === "weekly_workouts") {
    if (
      !Number.isInteger(values.targetValue) ||
      values.targetValue > 14
    ) {
      throw new Error("Weekly workout targets must be between 1 and 14.");
    }
  }

  if (values.type === "weekly_sets") {
    if (
      !Number.isInteger(values.targetValue) ||
      values.targetValue > 500
    ) {
      throw new Error("Weekly set targets must be between 1 and 500.");
    }
  }

  if (
    values.type === "exercise_strength" &&
    values.targetValue > 1000
  ) {
    throw new Error("Strength targets cannot exceed 1000 kg.");
  }

  if (
    values.type !== "weekly_workouts" &&
    values.type !== "weekly_sets" &&
    values.type !== "exercise_strength"
  ) {
    throw new Error("Invalid goal type.");
  }

  if (
    values.type === "exercise_strength" &&
    !values.exerciseId
  ) {
    throw new Error("Select an exercise for this goal.");
  }

  return {
    title,
    targetValue: String(values.targetValue),
  };
}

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

export async function createTrainingGoal(values: GoalValues) {
  const user = await requireUser();

  const validated = validateValues(values);

  if (values.type === "exercise_strength") {
    await validateExercise(values.exerciseId, user.id);
  }

  await db.insert(trainingGoals).values({
    profileId: user.id,
    type: values.type,
    title: validated.title,
    targetValue: validated.targetValue,
    exerciseId:
      values.type === "exercise_strength"
        ? values.exerciseId!
        : null,
  });

  await syncTrainingGoalCompletion(user.id);

  revalidatePath("/goals");
}

export async function updateTrainingGoal(
  goalId: string,
  values: Omit<GoalValues, "type">,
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

  const validated = validateValues({
    ...values,
    type: goal.type,
  });

  if (goal.type === "exercise_strength") {
    await validateExercise(values.exerciseId, user.id);
  }

  const definitionChanged =
    Number(goal.targetValue) !== values.targetValue ||
    (goal.exerciseId ?? null) !== (values.exerciseId ?? null);

  await db
    .update(trainingGoals)
    .set({
      title: validated.title,
      targetValue: validated.targetValue,
      exerciseId:
        goal.type === "exercise_strength"
          ? values.exerciseId!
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
