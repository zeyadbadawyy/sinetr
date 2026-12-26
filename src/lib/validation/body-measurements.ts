import { z } from "zod";

const measurementValue = z.number().finite().positive().max(300).optional();

export const saveBodyMeasurementsSchema = z
  .object({
    recordedOn: z.iso.date(),
    neck: measurementValue,
    shoulders: measurementValue,
    chest: measurementValue,
    leftArm: measurementValue,
    rightArm: measurementValue,
    waist: measurementValue,
    hips: measurementValue,
    leftThigh: measurementValue,
    rightThigh: measurementValue,
    leftCalf: measurementValue,
    rightCalf: measurementValue,
  })
  .superRefine((values, context) => {
    const hasMeasurement = [
      values.neck,
      values.shoulders,
      values.chest,
      values.leftArm,
      values.rightArm,
      values.waist,
      values.hips,
      values.leftThigh,
      values.rightThigh,
      values.leftCalf,
      values.rightCalf,
    ].some((value) => value !== undefined);

    if (!hasMeasurement) {
      context.addIssue({
        code: "custom",
        message: "Enter at least one body measurement.",
        path: ["waist"],
      });
    }
  });

export type SaveBodyMeasurementsInput = z.infer<
  typeof saveBodyMeasurementsSchema
>;
