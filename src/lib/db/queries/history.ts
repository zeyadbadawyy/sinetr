import { and, desc, eq, isNotNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  exercises,
  programWorkouts,
  sets,
  workoutSessions,
} from "@/lib/db/schema";

export async function getWorkoutHistory(profileId: string) {
  return db
    .select({
      id: workoutSessions.id,
      startedAt: workoutSessions.startedAt,
      completedAt: workoutSessions.completedAt,
      workoutName: programWorkouts.name,
      exerciseCount: sql<number>`count(distinct ${sets.exerciseId})::int`,
      totalSets: sql<number>`count(${sets.id}) filter (where ${sets.completed})::int`,
      totalVolume: sql<number>`
        coalesce(
          sum(
            case
              when ${sets.completed}
                and ${sets.weight} is not null
                and ${sets.reps} is not null
              then ${sets.weight} * ${sets.reps}
              else 0
            end
          ),
          0
        )::float8
      `,
    })
    .from(workoutSessions)
    .leftJoin(
      programWorkouts,
      eq(workoutSessions.programWorkoutId, programWorkouts.id),
    )
    .leftJoin(sets, eq(sets.workoutSessionId, workoutSessions.id))
    .where(
      and(
        eq(workoutSessions.profileId, profileId),
        isNotNull(workoutSessions.completedAt),
      ),
    )
    .groupBy(
      workoutSessions.id,
      workoutSessions.startedAt,
      workoutSessions.completedAt,
      programWorkouts.name,
    )
    .orderBy(desc(workoutSessions.completedAt));
}

export async function getWorkoutHistoryDetail(
  sessionId: string,
  profileId: string,
) {
  const [session] = await db
    .select({
      id: workoutSessions.id,
      profileId: workoutSessions.profileId,
      startedAt: workoutSessions.startedAt,
      completedAt: workoutSessions.completedAt,
      notes: workoutSessions.notes,
      workoutName: programWorkouts.name,
    })
    .from(workoutSessions)
    .leftJoin(
      programWorkouts,
      eq(workoutSessions.programWorkoutId, programWorkouts.id),
    )
    .where(
      and(
        eq(workoutSessions.id, sessionId),
        eq(workoutSessions.profileId, profileId),
        isNotNull(workoutSessions.completedAt),
      ),
    )
    .limit(1);

  if (!session) {
    return null;
  }

  const exerciseRows = await db
    .select({
      exerciseId: exercises.id,
      exerciseName: exercises.name,
      setNumber: sets.setNumber,
      weight: sets.weight,
      reps: sets.reps,
      rir: sets.rir,
      completed: sets.completed,
      durationSeconds: sets.durationSeconds,
      distance: sets.distance,
    })
    .from(sets)
    .innerJoin(exercises, eq(sets.exerciseId, exercises.id))
    .where(eq(sets.workoutSessionId, sessionId))
    .orderBy(sets.exerciseId, sets.setNumber);

  const exercisesById = new Map<
    string,
    {
      id: string;
      name: string;
      sets: {
        setNumber: number;
        weight: string | null;
        reps: number | null;
        rir: number | null;
        completed: boolean;
        durationSeconds: number | null;
        distance: number | null;
      }[];
    }
  >();

  for (const row of exerciseRows) {
    if (!exercisesById.has(row.exerciseId)) {
      exercisesById.set(row.exerciseId, {
        id: row.exerciseId,
        name: row.exerciseName,
        sets: [],
      });
    }

    exercisesById.get(row.exerciseId)!.sets.push({
      setNumber: row.setNumber,
      weight: row.weight,
      reps: row.reps,
      rir: row.rir,
      completed: row.completed,
      durationSeconds: row.durationSeconds,
      distance: row.distance,
    });
  }

  return {
    ...session,
    exercises: Array.from(exercisesById.values()),
  };
}
