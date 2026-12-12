
"use server";

import { eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import {
  programWorkouts,
  programs,
  workoutExercises,
  workoutSessions,
} from "@/lib/db/schema";
import { getProgramById } from "@/lib/db/queries/programs";
import { requireUser } from "@/lib/auth/require-user";
import {
  exerciseIdSchema,
  moveDirectionSchema,
  updateProgramSchema,
  updateWorkoutExerciseSchema,
  workoutDayNameSchema,
} from "@/lib/validation";

export async function updateProgram(
  programId: string,
  values: {
    name: string;
    description: string | null;
  },
) {
  const user = await requireUser();

  const program = await getProgramById(programId);

  if (!program || program.creatorId !== user.id) {
    throw new Error("Program not found.");
  }

  const validated = updateProgramSchema.parse(values);

  await db
    .update(programs)
    .set({
      name: validated.name,
      description: validated.description,
      updatedAt: new Date(),
    })
    .where(eq(programs.id, programId));

  revalidatePath(`/programs/${programId}`);
  revalidatePath("/programs");
}

export async function createWorkoutDay(
  programId: string,
  name: string,
) {
  const user = await requireUser();

  const program = await getProgramById(programId);

  if (!program || program.creatorId !== user.id) {
    throw new Error("Program not found.");
  }

  const cleanName = workoutDayNameSchema.parse(name);

  const nextDay = program.workouts.length + 1;

  await db.insert(programWorkouts).values({
    programId,
    name: cleanName,
    dayNumber: nextDay,
  });

  revalidatePath(`/programs/${programId}`);
}

export async function addExerciseToWorkout(
  programId: string,
  workoutId: string,
  exerciseId: string,
) {
  const user = await requireUser();

  const program = await getProgramById(programId);

  if (!program || program.creatorId !== user.id) {
    throw new Error("Program not found.");
  }

  const workout = program.workouts.find(
    (item) => item.id === workoutId,
  );

  if (!workout) {
    throw new Error("Workout not found.");
  }

  const validatedExerciseId = exerciseIdSchema.parse(exerciseId);

  const nextOrder = workout.exercises.length;

  await db.insert(workoutExercises).values({
    workoutId,
    exerciseId: validatedExerciseId,
    orderIndex: nextOrder,
    targetSets: 3,
    targetRepsMin: 8,
    targetRepsMax: 12,
    restSeconds: 120,
  });

  revalidatePath(`/programs/${programId}`);
}

export async function updateWorkoutExercise(
  programId: string,
  workoutExerciseId: string,
  values: {
    targetSets: number;
    targetRepsMin: number | null;
    targetRepsMax: number | null;
    restSeconds: number | null;
  },
) {
  const user = await requireUser();

  const program = await getProgramById(programId);

  if (!program || program.creatorId !== user.id) {
    throw new Error("Program not found.");
  }

  const item = program.workouts
    .flatMap((workout) => workout.exercises)
    .find((exercise) => exercise.id === workoutExerciseId);

  if (!item) {
    throw new Error("Exercise not found.");
  }

  const validated = updateWorkoutExerciseSchema.parse(values);

  await db
    .update(workoutExercises)
    .set({
      targetSets: validated.targetSets,
      targetRepsMin: validated.targetRepsMin,
      targetRepsMax: validated.targetRepsMax,
      restSeconds: validated.restSeconds,
    })
    .where(eq(workoutExercises.id, workoutExerciseId));

  revalidatePath(`/programs/${programId}`);
}

export async function removeExerciseFromWorkout(
  programId: string,
  workoutExerciseId: string,
) {
  const user = await requireUser();

  const program = await getProgramById(programId);

  if (!program || program.creatorId !== user.id) {
    throw new Error("Program not found.");
  }

  const item = program.workouts
    .flatMap((workout) => workout.exercises)
    .find((exercise) => exercise.id === workoutExerciseId);

  if (!item) {
    throw new Error("Exercise not found.");
  }

  await db
    .delete(workoutExercises)
    .where(eq(workoutExercises.id, workoutExerciseId));

  await db
    .update(workoutExercises)
    .set({
      orderIndex: sql`${workoutExercises.orderIndex} - 1`,
    })
    .where(
      sql`
        ${workoutExercises.workoutId} = ${item.workoutId}
        AND ${workoutExercises.orderIndex} > ${item.orderIndex}
      `,
    );

  revalidatePath(`/programs/${programId}`);
}

export async function moveWorkoutExercise(
  programId: string,
  workoutExerciseId: string,
  direction: "up" | "down",
) {
  const user = await requireUser();

  const program = await getProgramById(programId);

  if (!program || program.creatorId !== user.id) {
    throw new Error("Program not found.");
  }

  const currentWorkout = program.workouts.find((workout) =>
    workout.exercises.some(
      (exercise) => exercise.id === workoutExerciseId,
    ),
  );

  if (!currentWorkout) {
    throw new Error("Exercise not found.");
  }

  const exercises = [...currentWorkout.exercises].sort(
    (a, b) => a.orderIndex - b.orderIndex,
  );

  const currentIndex = exercises.findIndex(
    (exercise) => exercise.id === workoutExerciseId,
  );

  if (currentIndex === -1) {
    throw new Error("Exercise not found.");
  }

  const validatedDirection = moveDirectionSchema.parse(direction);

  const targetIndex =
    validatedDirection === "up"
      ? currentIndex - 1
      : currentIndex + 1;

  if (
    targetIndex < 0 ||
    targetIndex >= exercises.length
  ) {
    return;
  }

  const current = exercises[currentIndex];
  const target = exercises[targetIndex];

  await db.transaction(async (tx) => {
    await tx
      .update(workoutExercises)
      .set({ orderIndex: -1 })
      .where(eq(workoutExercises.id, current.id));

    await tx
      .update(workoutExercises)
      .set({ orderIndex: current.orderIndex })
      .where(eq(workoutExercises.id, target.id));

    await tx
      .update(workoutExercises)
      .set({ orderIndex: target.orderIndex })
      .where(eq(workoutExercises.id, current.id));
  });

  revalidatePath(`/programs/${programId}`);
}

export async function updateWorkoutDay(
  programId: string,
  workoutId: string,
  name: string,
) {
  const user = await requireUser();

  const program = await getProgramById(programId);

  if (!program || program.creatorId !== user.id) {
    throw new Error("Program not found.");
  }

  const workout = program.workouts.find(
    (item) => item.id === workoutId,
  );

  if (!workout) {
    throw new Error("Workout day not found.");
  }

  const cleanName = workoutDayNameSchema.parse(name);

  await db
    .update(programWorkouts)
    .set({
      name: cleanName,
    })
    .where(eq(programWorkouts.id, workoutId));

  revalidatePath(`/programs/${programId}`);
}

export async function moveWorkoutDay(
  programId: string,
  workoutId: string,
  direction: "up" | "down",
) {
  const user = await requireUser();

  const program = await getProgramById(programId);

  if (!program || program.creatorId !== user.id) {
    throw new Error("Program not found.");
  }

  const workouts = [...program.workouts].sort(
    (a, b) => a.dayNumber - b.dayNumber,
  );

  const currentIndex = workouts.findIndex(
    (workout) => workout.id === workoutId,
  );

  if (currentIndex === -1) {
    throw new Error("Workout day not found.");
  }

  const validatedDirection = moveDirectionSchema.parse(direction);

  const targetIndex =
    validatedDirection === "up"
      ? currentIndex - 1
      : currentIndex + 1;

  if (
    targetIndex < 0 ||
    targetIndex >= workouts.length
  ) {
    return;
  }

  const current = workouts[currentIndex];
  const target = workouts[targetIndex];

  await db.transaction(async (tx) => {
    await tx
      .update(programWorkouts)
      .set({ dayNumber: -1 })
      .where(eq(programWorkouts.id, current.id));

    await tx
      .update(programWorkouts)
      .set({ dayNumber: current.dayNumber })
      .where(eq(programWorkouts.id, target.id));

    await tx
      .update(programWorkouts)
      .set({ dayNumber: target.dayNumber })
      .where(eq(programWorkouts.id, current.id));
  });

  revalidatePath(`/programs/${programId}`);
}

export async function removeWorkoutDay(
  programId: string,
  workoutId: string,
) {
  const user = await requireUser();

  const program = await getProgramById(programId);

  if (!program || program.creatorId !== user.id) {
    throw new Error("Program not found.");
  }

  const workout = program.workouts.find(
    (item) => item.id === workoutId,
  );

  if (!workout) {
    throw new Error("Workout day not found.");
  }

  const existingSessions = await db
    .select({ id: workoutSessions.id })
    .from(workoutSessions)
    .where(eq(workoutSessions.programWorkoutId, workoutId))
    .limit(1);

  if (existingSessions.length > 0) {
    throw new Error(
      "This workout day has workout history and cannot be deleted. Your training history is being preserved.",
    );
  }

  await db
    .delete(programWorkouts)
    .where(eq(programWorkouts.id, workoutId));

  await db
    .update(programWorkouts)
    .set({
      dayNumber: sql`${programWorkouts.dayNumber} - 1`,
    })
    .where(
      sql`
        ${programWorkouts.programId} = ${programId}
        AND ${programWorkouts.dayNumber} > ${workout.dayNumber}
      `,
    );

  revalidatePath(`/programs/${programId}`);
}


export async function deleteProgram(programId: string) {
  const user = await requireUser();
  const program = await getProgramById(programId);

  if (!program || program.creatorId !== user.id) {
    throw new Error("Program not found.");
  }

  const workoutIds = program.workouts.map((workout) => workout.id);

  if (workoutIds.length > 0) {
    const existingSessions = await db
      .select({ id: workoutSessions.id })
      .from(workoutSessions)
      .where(inArray(workoutSessions.programWorkoutId, workoutIds))
      .limit(1);

    if (existingSessions.length > 0) {
      throw new Error(
        "This program has workout history and cannot be deleted. Your training history is being preserved.",
      );
    }
  }

  await db
    .delete(programs)
    .where(eq(programs.id, programId));

  revalidatePath("/programs");
}
