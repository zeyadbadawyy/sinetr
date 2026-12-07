
import {
  and,
  asc,
  eq,
  gte,
  isNotNull,
  lt,
} from "drizzle-orm";

import { db } from "@/lib/db";
import {
  exercises,
  sets,
  trainingGoals,
  workoutSessions,
} from "@/lib/db/schema";

function getWeekStart(date: Date) {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);

  const day = start.getUTCDay();
  start.setUTCDate(start.getUTCDate() - ((day + 6) % 7));

  return start;
}

function getNextWeekStart(date: Date) {
  const next = getWeekStart(date);
  next.setUTCDate(next.getUTCDate() + 7);
  return next;
}

function estimateOneRepMax(weight: number, reps: number) {
  return weight * (1 + reps / 30);
}

export async function getTrainingGoals(profileId: string) {
  const goals = await db
    .select({
      id: trainingGoals.id,
      profileId: trainingGoals.profileId,
      type: trainingGoals.type,
      title: trainingGoals.title,
      targetValue: trainingGoals.targetValue,
      exerciseId: trainingGoals.exerciseId,
      exerciseName: exercises.name,
      isActive: trainingGoals.isActive,
      completedAt: trainingGoals.completedAt,
      createdAt: trainingGoals.createdAt,
      updatedAt: trainingGoals.updatedAt,
    })
    .from(trainingGoals)
    .leftJoin(
      exercises,
      eq(trainingGoals.exerciseId, exercises.id),
    )
    .where(eq(trainingGoals.profileId, profileId))
    .orderBy(asc(trainingGoals.createdAt));

  const now = new Date();
  const weekStart = getWeekStart(now);
  const nextWeekStart = getNextWeekStart(now);

  const weeklyWorkouts = await db
    .select({ id: workoutSessions.id })
    .from(workoutSessions)
    .where(
      and(
        eq(workoutSessions.profileId, profileId),
        isNotNull(workoutSessions.completedAt),
        gte(workoutSessions.completedAt, weekStart),
        lt(workoutSessions.completedAt, nextWeekStart),
      ),
    );

  const weeklySets = await db
    .select({ id: sets.id })
    .from(sets)
    .innerJoin(
      workoutSessions,
      eq(sets.workoutSessionId, workoutSessions.id),
    )
    .where(
      and(
        eq(workoutSessions.profileId, profileId),
        isNotNull(workoutSessions.completedAt),
        gte(workoutSessions.completedAt, weekStart),
        lt(workoutSessions.completedAt, nextWeekStart),
        eq(sets.completed, true),
      ),
    );

  const strengthRows = await db
    .select({
      exerciseId: sets.exerciseId,
      weight: sets.weight,
      reps: sets.reps,
    })
    .from(sets)
    .innerJoin(
      workoutSessions,
      eq(sets.workoutSessionId, workoutSessions.id),
    )
    .innerJoin(
      exercises,
      eq(sets.exerciseId, exercises.id),
    )
    .where(
      and(
        eq(workoutSessions.profileId, profileId),
        isNotNull(workoutSessions.completedAt),
        eq(sets.completed, true),
        eq(exercises.category, "strength"),
      ),
    );

  const bestStrengthByExercise = new Map<string, number>();

  for (const row of strengthRows) {
    if (row.weight === null || row.reps === null) continue;

    const weight = Number(row.weight);
    const reps = row.reps;

    if (
      !Number.isFinite(weight) ||
      weight <= 0 ||
      reps <= 0 ||
      reps > 30
    ) {
      continue;
    }

    const estimated = estimateOneRepMax(weight, reps);
    const current = bestStrengthByExercise.get(row.exerciseId) ?? 0;

    if (estimated > current) {
      bestStrengthByExercise.set(row.exerciseId, estimated);
    }
  }

  return goals.map((goal) => {
    let currentValue = 0;

    if (goal.type === "weekly_workouts") {
      currentValue = weeklyWorkouts.length;
    } else if (goal.type === "weekly_sets") {
      currentValue = weeklySets.length;
    } else if (goal.type === "exercise_strength" && goal.exerciseId) {
      currentValue =
        bestStrengthByExercise.get(goal.exerciseId) ?? 0;
    }

    const targetValue = Number(goal.targetValue);

    const progress =
      targetValue > 0
        ? Math.min((currentValue / targetValue) * 100, 100)
        : 0;

    return {
      ...goal,
      currentValue: Number(currentValue.toFixed(1)),
      targetValue,
      progress: Number(progress.toFixed(1)),
      isCompleted: currentValue >= targetValue,
    };
  });
}

export async function syncTrainingGoalCompletion(profileId: string) {
  const now = new Date();
  const weekStart = getWeekStart(now);
  const goals = await getTrainingGoals(profileId);

  for (const goal of goals) {
    if (!goal.isActive || !goal.isCompleted) {
      continue;
    }

    if (goal.type === "exercise_strength") {
      if (goal.completedAt) continue;
    } else {
      if (
        goal.completedAt &&
        goal.completedAt >= weekStart
      ) {
        continue;
      }
    }

    await db
      .update(trainingGoals)
      .set({
        completedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(trainingGoals.id, goal.id),
          eq(trainingGoals.profileId, profileId),
          eq(trainingGoals.isActive, true),
        ),
      );
  }
}
