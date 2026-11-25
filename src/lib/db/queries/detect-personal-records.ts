
import {
  and,
  eq,
  inArray,
  isNotNull,
  lt,
} from "drizzle-orm";

import { db } from "@/lib/db";
import {
  sets,
  workoutSessions,
} from "@/lib/db/schema";

type PersonalRecordType = "weight" | "volume" | "reps";

type PersonalRecordAchievement = {
  exerciseId: string;
  type: PersonalRecordType;
  value: number;
  weight: number;
  reps: number;
  achievedAt: Date;
};

export async function detectPersonalRecords(
  sessionId: string,
  profileId: string,
): Promise<PersonalRecordAchievement[]> {
  const [session] = await db
    .select({
      completedAt: workoutSessions.completedAt,
    })
    .from(workoutSessions)
    .where(
      and(
        eq(workoutSessions.id, sessionId),
        eq(workoutSessions.profileId, profileId),
        isNotNull(workoutSessions.completedAt),
      ),
    )
    .limit(1);

  if (!session?.completedAt) return [];

  const currentSets = await db
    .select({
      exerciseId: sets.exerciseId,
      weight: sets.weight,
      reps: sets.reps,
    })
    .from(sets)
    .where(
      and(
        eq(sets.workoutSessionId, sessionId),
        eq(sets.completed, true),
        isNotNull(sets.weight),
        isNotNull(sets.reps),
      ),
    );

  if (currentSets.length === 0) return [];

  const exerciseIds = Array.from(
    new Set(currentSets.map((set) => set.exerciseId)),
  );

  const previousSets = await db
    .select({
      sessionId: workoutSessions.id,
      exerciseId: sets.exerciseId,
      weight: sets.weight,
      reps: sets.reps,
    })
    .from(sets)
    .innerJoin(
      workoutSessions,
      eq(sets.workoutSessionId, workoutSessions.id),
    )
    .where(
      and(
        eq(workoutSessions.profileId, profileId),
        lt(workoutSessions.completedAt, session.completedAt),
        inArray(sets.exerciseId, exerciseIds),
        isNotNull(workoutSessions.completedAt),
        eq(sets.completed, true),
        isNotNull(sets.weight),
        isNotNull(sets.reps),
      ),
    );

  const history = new Map<
    string,
    {
      maxWeight: number;
      maxRepsByWeight: Map<number, number>;
      volumeBySession: Map<string, number>;
    }
  >();

  for (const row of previousSets) {
    const weight = Number(row.weight);
    const reps = row.reps ?? 0;

    if (
      !Number.isFinite(weight) ||
      weight < 0 ||
      reps <= 0
    ) {
      continue;
    }

    let exerciseHistory = history.get(row.exerciseId);

    if (!exerciseHistory) {
      exerciseHistory = {
        maxWeight: 0,
        maxRepsByWeight: new Map(),
        volumeBySession: new Map(),
      };

      history.set(row.exerciseId, exerciseHistory);
    }

    exerciseHistory.maxWeight = Math.max(
      exerciseHistory.maxWeight,
      weight,
    );

    exerciseHistory.maxRepsByWeight.set(
      weight,
      Math.max(
        exerciseHistory.maxRepsByWeight.get(weight) ?? 0,
        reps,
      ),
    );

    exerciseHistory.volumeBySession.set(
      row.sessionId,
      (exerciseHistory.volumeBySession.get(row.sessionId) ?? 0)
        + weight * reps,
    );
  }

  const achievements: PersonalRecordAchievement[] = [];

  for (const exerciseId of exerciseIds) {
    const previous = history.get(exerciseId);

    const validSets = currentSets
      .filter((set) => set.exerciseId === exerciseId)
      .map((set) => ({
        weight: Number(set.weight),
        reps: set.reps ?? 0,
      }))
      .filter(
        (set) =>
          Number.isFinite(set.weight) &&
          set.weight >= 0 &&
          set.reps > 0,
      );

    if (validSets.length === 0) continue;

    const maxWeight = Math.max(
      ...validSets.map((set) => set.weight),
    );

    if (maxWeight > (previous?.maxWeight ?? 0)) {
      const bestSet = validSets.find(
        (set) => set.weight === maxWeight,
      )!;

      achievements.push({
        exerciseId,
        type: "weight",
        value: maxWeight,
        weight: bestSet.weight,
        reps: bestSet.reps,
        achievedAt: session.completedAt,
      });
    }

    const currentVolume = validSets.reduce(
      (total, set) => total + set.weight * set.reps,
      0,
    );

    const previousBestVolume = Math.max(
      0,
      ...Array.from(previous?.volumeBySession.values() ?? []),
    );

    if (currentVolume > previousBestVolume) {
      achievements.push({
        exerciseId,
        type: "volume",
        value: currentVolume,
        weight: 0,
        reps: 0,
        achievedAt: session.completedAt,
      });
    }

    const bestRepsByWeight = new Map<number, number>();

    for (const set of validSets) {
      bestRepsByWeight.set(
        set.weight,
        Math.max(
          bestRepsByWeight.get(set.weight) ?? 0,
          set.reps,
        ),
      );
    }

    for (const [weight, reps] of bestRepsByWeight) {
      const previousBestReps =
        previous?.maxRepsByWeight.get(weight) ?? 0;

      if (reps > previousBestReps) {
        achievements.push({
          exerciseId,
          type: "reps",
          value: reps,
          weight,
          reps,
          achievedAt: session.completedAt,
        });
      }
    }
  }

  return achievements;
}
