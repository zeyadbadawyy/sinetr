
import { z } from "zod";

export const nonEmptyString = (maxLength: number) =>
  z.string().trim().min(1, "This field is required.").max(maxLength);

export const optionalDescription = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .nullable()
    .optional()
    .transform((value) => value || null);

export const positiveInteger = z
  .number()
  .finite()
  .int()
  .min(1);

export const nonNegativeInteger = z
  .number()
  .finite()
  .int()
  .min(0);

export const positiveNumber = z
  .number()
  .finite()
  .positive();
