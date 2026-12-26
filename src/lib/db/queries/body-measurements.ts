import { asc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { bodyMeasurementEntries } from "@/lib/db/schema";

export async function getBodyMeasurementEntries(profileId: string) {
  return db
    .select({
      id: bodyMeasurementEntries.id,
      recordedOn: bodyMeasurementEntries.recordedOn,
      neck: bodyMeasurementEntries.neck,
      shoulders: bodyMeasurementEntries.shoulders,
      chest: bodyMeasurementEntries.chest,
      leftArm: bodyMeasurementEntries.leftArm,
      rightArm: bodyMeasurementEntries.rightArm,
      waist: bodyMeasurementEntries.waist,
      hips: bodyMeasurementEntries.hips,
      leftThigh: bodyMeasurementEntries.leftThigh,
      rightThigh: bodyMeasurementEntries.rightThigh,
      leftCalf: bodyMeasurementEntries.leftCalf,
      rightCalf: bodyMeasurementEntries.rightCalf,
    })
    .from(bodyMeasurementEntries)
    .where(eq(bodyMeasurementEntries.profileId, profileId))
    .orderBy(asc(bodyMeasurementEntries.recordedOn));
}
