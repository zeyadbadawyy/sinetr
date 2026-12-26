CREATE TABLE "body_measurement_entries" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profile_id" uuid NOT NULL,
  "recorded_on" date NOT NULL,
  "neck" numeric(6, 2),
  "shoulders" numeric(6, 2),
  "chest" numeric(6, 2),
  "left_arm" numeric(6, 2),
  "right_arm" numeric(6, 2),
  "waist" numeric(6, 2),
  "hips" numeric(6, 2),
  "left_thigh" numeric(6, 2),
  "right_thigh" numeric(6, 2),
  "left_calf" numeric(6, 2),
  "right_calf" numeric(6, 2),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "body_measurement_entries_profile_id_profiles_id_fk"
    FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id")
    ON DELETE cascade ON UPDATE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX "body_measurement_profile_date_unique"
  ON "body_measurement_entries" USING btree ("profile_id", "recorded_on");
