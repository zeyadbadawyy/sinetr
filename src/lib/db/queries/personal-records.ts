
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

type RecordData = {
  exerciseId: string;
  exerciseName: string;
  weight: number;
  reps: number;
  sessionId: string;
  achievedAt: Date;
};

type VolumeRecord = {
  sessionId: string;
  achievedAt: Date;
  volume: number;
};

export async function getPersonalRecords(profileId: string) {
  const rows = await db
    .select({
      sessionId: workoutSessions.id,
      completedAt: workoutSessions.completedAt,
      exerciseId: exercises.id,
      exerciseName: exercises.name,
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
        isNotNull(sets.weight),
        isNotNull(sets.reps),
      ),
    )
    .orderBy(
      asc(workoutSessions.completedAt),
    );

  const records = new Map<
    string,
    {
      exerciseId: string;
      exerciseName: string;
      heaviestWeight: RecordData | null;
      highestReps: RecordData | null;
      volumeBySession: Map<string, VolumeRecord>;
    }
  >();

  for (const row of rows) {
    const weight = Number(row.weight);
    const reps = row.reps ?? 0;

    if (
      !Number.isFinite(weight) ||
      weight < 0 ||
      reps <= 0 ||
      !row.completedAt
    ) {
      continue;
    }

    const current: RecordData = {
      exerciseId: row.exerciseId,
      exerciseName: row.exerciseName,
      weight,
      reps,
      sessionId: row.sessionId,
      achievedAt: row.completedAt,
    };

    let exerciseRecord = records.get(row.exerciseId);

    if (!exerciseRecord) {
      exerciseRecord = {
        exerciseId: row.exerciseId,
        exerciseName: row.exerciseName,
        heaviestWeight: null,
        highestReps: null,
        volumeBySession: new Map(),
      };

      records.set(row.exerciseId, exerciseRecord);
    }

    if (
      !exerciseRecord.heaviestWeight ||
      weight > exerciseRecord.heaviestWeight.weight
    ) {
      exerciseRecord.heaviestWeight = current;
    }

    if (
      !exerciseRecord.highestReps ||
      reps > exerciseRecord.highestReps.reps
    ) {
      exerciseRecord.highestReps = current;
    }

    const existingVolume =
      exerciseRecord.volumeBySession.get(row.sessionId);

    exerciseRecord.volumeBySession.set(row.sessionId, {
      sessionId: row.sessionId,
      achievedAt: row.completedAt,
      volume: (existingVolume?.volume ?? 0) + weight * reps,
    });
  }

  return Array.from(records.values()).map((record) => {
    const volumeRecords = Array.from(
      record.volumeBySession.values(),
    );

    const highestVolume = volumeRecords.reduce<
      VolumeRecord | null
    >(
      (best, current) =>
        !best || current.volume > best.volume
          ? current
          : best,
      null,
    );

    return {
      exerciseId: record.exerciseId,
      exerciseName: record.exerciseName,
      heaviestWeight: record.heaviestWeight,
      highestReps: record.highestReps,
      highestVolume,
    };
  });
}
