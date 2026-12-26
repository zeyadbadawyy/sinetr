import {
  boolean,
  date,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  uniqueIndex
} from "drizzle-orm/pg-core";

/* ----------------------------- */
/* Profiles                      */
/* ----------------------------- */

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  username: text("username").notNull().unique(),
  displayName: text("display_name").notNull(),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/* ----------------------------- */
/* Exercises                     */
/* ----------------------------- */

export const exerciseCategoryEnum = pgEnum("exercise_category", [
  "strength",
  "cardio",
  "mobility",
  "stretching",
]);

export const exerciseEquipmentEnum = pgEnum("exercise_equipment", [
  "barbell",
  "dumbbell",
  "cable",
  "machine",
  "bodyweight",
  "kettlebell",
  "band",
  "other",
]);

export const muscleGroupEnum = pgEnum("muscle_group", [
  "chest",
  "back",
  "shoulders",
  "biceps",
  "triceps",
  "forearms",
  "quadriceps",
  "hamstrings",
  "glutes",
  "calves",
  "abdominals",
  "lower_back",
  "traps",
  "adductors",
  "abductors",
]);

export const exercises = pgTable("exercises", {
  id: uuid("id").defaultRandom().primaryKey(),

  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),

  category: exerciseCategoryEnum("category").notNull(),
  equipment: exerciseEquipmentEnum("equipment").notNull(),

  description: text("description"),
  instructions: text("instructions"),

  isPublic: boolean("is_public").default(true).notNull(),

  createdBy: uuid("created_by").references(() => profiles.id, {
    onDelete: "set null",
  }),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const exerciseMuscles = pgTable("exercise_muscles", {
  id: uuid("id").defaultRandom().primaryKey(),

  exerciseId: uuid("exercise_id")
    .notNull()
    .references(() => exercises.id, { onDelete: "cascade" }),

  muscle: muscleGroupEnum("muscle").notNull(),

  isPrimary: boolean("is_primary").default(false).notNull(),
});

/* ----------------------------- */
/* Programs                      */
/* ----------------------------- */

export const programs = pgTable("programs", {
  id: uuid("id").defaultRandom().primaryKey(),

  creatorId: uuid("creator_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),

  name: text("name").notNull(),
  description: text("description"),

  isPublic: boolean("is_public").default(false).notNull(),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const programWorkouts = pgTable("program_workouts", {
  id: uuid("id").defaultRandom().primaryKey(),

  programId: uuid("program_id")
    .notNull()
    .references(() => programs.id, { onDelete: "cascade" }),

  name: text("name").notNull(),

  dayNumber: integer("day_number").notNull(),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const workoutExercises = pgTable("workout_exercises", {
  id: uuid("id").defaultRandom().primaryKey(),

  workoutId: uuid("workout_id")
    .notNull()
    .references(() => programWorkouts.id, { onDelete: "cascade" }),

  exerciseId: uuid("exercise_id")
    .notNull()
    .references(() => exercises.id, { onDelete: "restrict" }),

  orderIndex: integer("order_index").notNull(),

  targetSets: integer("target_sets").notNull(),

  targetRepsMin: integer("target_reps_min"),
  targetRepsMax: integer("target_reps_max"),

  restSeconds: integer("rest_seconds"),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/* ----------------------------- */
/* Workout Sessions               */
/* ----------------------------- */

export const workoutSessions = pgTable("workout_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  profileId: uuid("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  programWorkoutId: uuid("program_workout_id").references(
    () => programWorkouts.id,
    { onDelete: "set null" },
  ),
  startedAt: timestamp("started_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  notes: text("notes"),
});

/* ----------------------------- */
/* Sets                          */
/* ----------------------------- */


export const sets = pgTable(
  "sets",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    workoutSessionId: uuid("workout_session_id")
      .notNull()
      .references(() => workoutSessions.id, {
        onDelete: "cascade",
      }),

    exerciseId: uuid("exercise_id")
      .notNull()
      .references(() => exercises.id, {
        onDelete: "restrict",
      }),

    setNumber: integer("set_number").notNull(),
    weight: numeric("weight", { precision: 8, scale: 2 }),
    reps: integer("reps"),
    rir: integer("rir"),
    durationSeconds: integer("duration_seconds"),
    distance: integer("distance"),
    completed: boolean("completed").default(true).notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("sets_session_exercise_set_unique").on(
      table.workoutSessionId,
      table.exerciseId,
      table.setNumber,
    ),
  ],
);


/* ----------------------------- */
/* Training Goals                */
/* ----------------------------- */

export const trainingGoalTypeEnum = pgEnum("training_goal_type", [
  "weekly_workouts",
  "weekly_sets",
  "exercise_strength",
]);

export const trainingGoals = pgTable("training_goals", {
  id: uuid("id").defaultRandom().primaryKey(),

  profileId: uuid("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),

  type: trainingGoalTypeEnum("type").notNull(),

  title: text("title").notNull(),

  targetValue: numeric("target_value", {
    precision: 10,
    scale: 2,
  }).notNull(),

  exerciseId: uuid("exercise_id").references(() => exercises.id, {
    onDelete: "cascade",
  }),

  isActive: boolean("is_active").default(true).notNull(),

  completedAt: timestamp("completed_at", { withTimezone: true }),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});


/* ----------------------------- */
/* Bodyweight Entries            */
/* ----------------------------- */

export const bodyweightEntries = pgTable(
  "bodyweight_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),

    weight: numeric("weight", {
      precision: 6,
      scale: 2,
    }).notNull(),

    recordedOn: date("recorded_on", { mode: "string" }).notNull(),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bodyweight_profile_date_unique").on(
      table.profileId,
      table.recordedOn,
    ),
  ],
);

/* ----------------------------- */
/* Body Measurement Entries      */
/* ----------------------------- */

export const bodyMeasurementEntries = pgTable(
  "body_measurement_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),

    recordedOn: date("recorded_on", { mode: "string" }).notNull(),

    neck: numeric("neck", { precision: 6, scale: 2 }),
    shoulders: numeric("shoulders", { precision: 6, scale: 2 }),
    chest: numeric("chest", { precision: 6, scale: 2 }),
    leftArm: numeric("left_arm", { precision: 6, scale: 2 }),
    rightArm: numeric("right_arm", { precision: 6, scale: 2 }),
    waist: numeric("waist", { precision: 6, scale: 2 }),
    hips: numeric("hips", { precision: 6, scale: 2 }),
    leftThigh: numeric("left_thigh", { precision: 6, scale: 2 }),
    rightThigh: numeric("right_thigh", { precision: 6, scale: 2 }),
    leftCalf: numeric("left_calf", { precision: 6, scale: 2 }),
    rightCalf: numeric("right_calf", { precision: 6, scale: 2 }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("body_measurement_profile_date_unique").on(
      table.profileId,
      table.recordedOn,
    ),
  ],
);
