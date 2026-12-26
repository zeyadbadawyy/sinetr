"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { bodyMeasurementEntries } from "@/lib/db/schema";
import {
  saveBodyMeasurementsSchema,
  type SaveBodyMeasurementsInput,
} from "@/lib/validation";

export async function saveBodyMeasurements(values: SaveBodyMeasurementsInput) {
  const user = await requireUser();
  const validated = saveBodyMeasurementsSchema.parse(values);

  if (validated.recordedOn > new Date().toISOString().slice(0, 10)) {
    throw new Error("Measurement date cannot be in the future.");
  }

  const measurements = {
    neck: validated.neck?.toFixed(2) ?? null,
    shoulders: validated.shoulders?.toFixed(2) ?? null,
    chest: validated.chest?.toFixed(2) ?? null,
    leftArm: validated.leftArm?.toFixed(2) ?? null,
    rightArm: validated.rightArm?.toFixed(2) ?? null,
    waist: validated.waist?.toFixed(2) ?? null,
    hips: validated.hips?.toFixed(2) ?? null,
    leftThigh: validated.leftThigh?.toFixed(2) ?? null,
    rightThigh: validated.rightThigh?.toFixed(2) ?? null,
    leftCalf: validated.leftCalf?.toFixed(2) ?? null,
    rightCalf: validated.rightCalf?.toFixed(2) ?? null,
  };

  await db
    .insert(bodyMeasurementEntries)
    .values({
      profileId: user.id,
      recordedOn: validated.recordedOn,
      ...measurements,
    })
    .onConflictDoUpdate({
      target: [
        bodyMeasurementEntries.profileId,
        bodyMeasurementEntries.recordedOn,
      ],
      set: {
        neck: sql`coalesce(excluded."neck", "body_measurement_entries"."neck")`,
        shoulders: sql`coalesce(excluded."shoulders", "body_measurement_entries"."shoulders")`,
        chest: sql`coalesce(excluded."chest", "body_measurement_entries"."chest")`,
        leftArm: sql`coalesce(excluded."left_arm", "body_measurement_entries"."left_arm")`,
        rightArm: sql`coalesce(excluded."right_arm", "body_measurement_entries"."right_arm")`,
        waist: sql`coalesce(excluded."waist", "body_measurement_entries"."waist")`,
        hips: sql`coalesce(excluded."hips", "body_measurement_entries"."hips")`,
        leftThigh: sql`coalesce(excluded."left_thigh", "body_measurement_entries"."left_thigh")`,
        rightThigh: sql`coalesce(excluded."right_thigh", "body_measurement_entries"."right_thigh")`,
        leftCalf: sql`coalesce(excluded."left_calf", "body_measurement_entries"."left_calf")`,
        rightCalf: sql`coalesce(excluded."right_calf", "body_measurement_entries"."right_calf")`,
        updatedAt: new Date(),
      },
    });

  revalidatePath("/progress");
  revalidatePath("/progress/measurements");
}

export async function deleteBodyMeasurementEntry(entryId: string) {
  const user = await requireUser();

  await db
    .delete(bodyMeasurementEntries)
    .where(
      and(
        eq(bodyMeasurementEntries.id, entryId),
        eq(bodyMeasurementEntries.profileId, user.id),
      ),
    );

  revalidatePath("/progress/measurements");
}
