import {
  and,
  asc,
  eq,
  isNotNull,
} from "drizzle-orm";

import { db } from "@/lib/db";
import {
  programWorkouts,
  sets,
  workoutSessions,
} from "@/lib/db/schema";

export async function getExerciseProgress(
  profileId: string,
  exerciseId: string,
) {
  const rows = await db
    .select({
      sessionId: workoutSessions.id,
      completedAt: workoutSessions.completedAt,
      workoutName: programWorkouts.name,
      setNumber: sets.setNumber,
      weight: sets.weight,
      reps: sets.reps,
    })
    .from(sets)
    .innerJoin(
      workoutSessions,
      eq(sets.workoutSessionId, workoutSessions.id),
    )
    .leftJoin(
      programWorkouts,
      eq(
        workoutSessions.programWorkoutId,
        programWorkouts.id,
      ),
    )
    .where(
      and(
        eq(workoutSessions.profileId, profileId),
        eq(sets.exerciseId, exerciseId),
        eq(sets.completed, true),
        isNotNull(sets.weight),
        isNotNull(sets.reps),
        isNotNull(workoutSessions.completedAt),
      ),
    )
    .orderBy(
      asc(workoutSessions.completedAt),
      asc(sets.setNumber),
    );

  const sessions = new Map<
    string,
    {
      sessionId: string;
      completedAt: Date;
      workoutName: string | null;
      bestWeight: number;
      bestSetReps: number;
      totalVolume: number;
      completedSets: number;
    }
  >();

  for (const row of rows) {
    const weight = Number(row.weight);
    const reps = row.reps ?? 0;

    if (!Number.isFinite(weight) || weight < 0 || reps <= 0) {
      continue;
    }

    let session = sessions.get(row.sessionId);

    if (!session) {
      session = {
        sessionId: row.sessionId,
        completedAt: row.completedAt!,
        workoutName: row.workoutName,
        bestWeight: weight,
        bestSetReps: reps,
        totalVolume: 0,
        completedSets: 0,
      };

      sessions.set(row.sessionId, session);
    }

    if (weight > session.bestWeight) {
      session.bestWeight = weight;
      session.bestSetReps = reps;
    }

    session.totalVolume += weight * reps;
    session.completedSets += 1;
  }

  return Array.from(sessions.values());
}