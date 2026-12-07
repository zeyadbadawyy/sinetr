
"use server";

import { and, eq, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import {
  programWorkouts,
  workoutSessions,
} from "@/lib/db/schema";
import { syncTrainingGoalCompletion } from "@/lib/db/queries/training-goals";

export async function completeWorkout(sessionId: string) {
  const user = await requireUser();

  const [session] = await db
    .select()
    .from(workoutSessions)
    .where(eq(workoutSessions.id, sessionId))
    .limit(1);

  if (!session) {
    throw new Error("Workout session not found.");
  }

  if (session.profileId !== user.id) {
    throw new Error("Unauthorized.");
  }

  if (session.completedAt) {
    redirect(`/history/${sessionId}`);
  }

  let programId: string | null = null;

  if (session.programWorkoutId) {
    const [workout] = await db
      .select({
        programId: programWorkouts.programId,
      })
      .from(programWorkouts)
      .where(
        eq(programWorkouts.id, session.programWorkoutId),
      )
      .limit(1);

    programId = workout?.programId ?? null;
  }

  await db
    .update(workoutSessions)
    .set({
      completedAt: new Date(),
    })
    .where(
      and(
        eq(workoutSessions.id, sessionId),
        eq(workoutSessions.profileId, user.id),
        isNull(workoutSessions.completedAt),
      ),
    );

  await syncTrainingGoalCompletion(user.id);

  if (programId) {
    revalidatePath(`/programs/${programId}`);
  }

  revalidatePath("/programs");
  revalidatePath("/history");
  revalidatePath("/goals");

  redirect(`/history/${sessionId}`);
}
