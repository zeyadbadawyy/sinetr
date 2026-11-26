
import {
  and,
  asc,
  eq,
  isNotNull,
} from "drizzle-orm";

import { db } from "@/lib/db";
import {
  exercises,
  sets,
  workoutSessions,
} from "@/lib/db/schema";

const WEEKS_TO_TRACK = 12;

function getWeekStart(date: Date) {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);

  const day = start.getUTCDay();
  const daysSinceMonday = (day + 6) % 7;

  start.setUTCDate(start.getUTCDate() - daysSinceMonday);

  return start;
}

function getWeekKey(date: Date) {
  return getWeekStart(date).toISOString().slice(0, 10);
}

function estimateOneRepMax(weight: number, reps: number) {
  return weight * (1 + reps / 30);
}

export async function getTrainingInsights(profileId: string) {
  const sessions = await db
    .select({
      id: workoutSessions.id,
      completedAt: workoutSessions.completedAt,
    })
    .from(workoutSessions)
    .where(
      and(
        eq(workoutSessions.profileId, profileId),
        isNotNull(workoutSessions.completedAt),
      ),
    )
    .orderBy(asc(workoutSessions.completedAt));

  const rows = await db
    .select({
      sessionId: workoutSessions.id,
      completedAt: workoutSessions.completedAt,
      exerciseId: exercises.id,
      exerciseName: exercises.name,
      category: exercises.category,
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
      ),
    )
    .orderBy(asc(workoutSessions.completedAt));

  const currentWeekStart = getWeekStart(new Date());

  const weeklyData = Array.from(
    { length: WEEKS_TO_TRACK },
    (_, index) => {
      const weekStart = new Date(currentWeekStart);

      weekStart.setUTCDate(
        weekStart.getUTCDate() -
          (WEEKS_TO_TRACK - 1 - index) * 7,
      );

      return {
        weekStart,
        weekKey: getWeekKey(weekStart),
        workouts: 0,
        completedSets: 0,
        strengthVolume: 0,
      };
    },
  );

  const weeklyByKey = new Map(
    weeklyData.map((week) => [week.weekKey, week]),
  );

  for (const session of sessions) {
    if (!session.completedAt) continue;

    const week = weeklyByKey.get(
      getWeekKey(session.completedAt),
    );

    if (week) {
      week.workouts += 1;
    }
  }

  type ExerciseSession = {
    sessionId: string;
    completedAt: Date;
    bestEstimatedOneRepMax: number;
  };

  const exerciseSessions = new Map<
    string,
    {
      exerciseId: string;
      exerciseName: string;
      sessions: Map<string, ExerciseSession>;
    }
  >();

  let totalCompletedSets = 0;

  for (const row of rows) {
    if (!row.completedAt) continue;

    totalCompletedSets += 1;

    const week = weeklyByKey.get(
      getWeekKey(row.completedAt),
    );

    if (week) {
      week.completedSets += 1;
    }

    const weight = Number(row.weight);
    const reps = row.reps ?? 0;

    if (
      row.category !== "strength" ||
      row.weight === null ||
      row.reps === null ||
      !Number.isFinite(weight) ||
      weight < 0 ||
      reps <= 0
    ) {
      continue;
    }

    if (week) {
      week.strengthVolume += weight * reps;
    }

    // Estimated 1RM is only useful here for loaded strength sets.
    if (weight <= 0 || reps > 30) continue;

    let exercise = exerciseSessions.get(row.exerciseId);

    if (!exercise) {
      exercise = {
        exerciseId: row.exerciseId,
        exerciseName: row.exerciseName,
        sessions: new Map(),
      };

      exerciseSessions.set(row.exerciseId, exercise);
    }

    const estimatedOneRepMax = estimateOneRepMax(
      weight,
      reps,
    );

    const existingSession = exercise.sessions.get(
      row.sessionId,
    );

    if (
      !existingSession ||
      estimatedOneRepMax >
        existingSession.bestEstimatedOneRepMax
    ) {
      exercise.sessions.set(row.sessionId, {
        sessionId: row.sessionId,
        completedAt: row.completedAt,
        bestEstimatedOneRepMax: estimatedOneRepMax,
      });
    }
  }

  const exerciseTrends = Array.from(
    exerciseSessions.values(),
  )
    .map((exercise) => {
      const history = Array.from(
        exercise.sessions.values(),
      ).sort(
        (a, b) =>
          a.completedAt.getTime() -
          b.completedAt.getTime(),
      );

      const recentSessions = history.slice(-3);
      const previousSessions = history.slice(-6, -3);

      const latest = history[history.length - 1];

      const average = (values: ExerciseSession[]) =>
        values.reduce(
          (total, session) =>
            total + session.bestEstimatedOneRepMax,
          0,
        ) / values.length;

      let changePercent: number | null = null;
      let status: "improving" | "declining" | "steady" | "insufficient_data" =
        "insufficient_data";

      if (
        previousSessions.length === 3 &&
        recentSessions.length === 3
      ) {
        const previousAverage = average(previousSessions);
        const recentAverage = average(recentSessions);

        if (previousAverage > 0) {
          changePercent =
            ((recentAverage - previousAverage) /
              previousAverage) *
            100;

          if (changePercent > 2) {
            status = "improving";
          } else if (changePercent < -2) {
            status = "declining";
          } else {
            status = "steady";
          }
        }
      }

      return {
        exerciseId: exercise.exerciseId,
        exerciseName: exercise.exerciseName,
        sessionCount: history.length,
        latestEstimatedOneRepMax:
          latest.bestEstimatedOneRepMax,
        latestSessionDate: latest.completedAt,
        changePercent:
          changePercent === null
            ? null
            : Number(changePercent.toFixed(1)),
        status,
      };
    })
    .sort(
      (a, b) =>
        b.latestSessionDate.getTime() -
        a.latestSessionDate.getTime(),
    )
    .slice(0, 8);

  const totalWorkouts = sessions.length;

  const totalWorkoutsLast12Weeks = weeklyData.reduce(
    (total, week) => total + week.workouts,
    0,
  );

  const activeWeeks = weeklyData.filter(
    (week) => week.workouts > 0,
  ).length;

  const totalStrengthVolume = weeklyData.reduce(
    (total, week) => total + week.strengthVolume,
    0,
  );

  return {
    totalWorkouts,
    totalCompletedSets,
    totalWorkoutsLast12Weeks,
    activeWeeks,
    averageWorkoutsPerWeek:
      totalWorkoutsLast12Weeks / WEEKS_TO_TRACK,
    totalStrengthVolume,
    weeklyData,
    exerciseTrends,
  };
}
