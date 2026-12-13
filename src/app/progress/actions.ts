"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { bodyweightEntries } from "@/lib/db/schema";
import {
  saveBodyweightSchema,
  type SaveBodyweightInput,
} from "@/lib/validation";

export async function saveBodyweight(values: SaveBodyweightInput) {
  const user = await requireUser();
  const validated = saveBodyweightSchema.parse(values);

  if (validated.recordedOn > new Date().toISOString().slice(0, 10)) {
    throw new Error("Weigh-in date cannot be in the future.");
  }

  await db
    .insert(bodyweightEntries)
    .values({
      profileId: user.id,
      weight: validated.weight.toFixed(2),
      recordedOn: validated.recordedOn,
    })
    .onConflictDoUpdate({
      target: [
        bodyweightEntries.profileId,
        bodyweightEntries.recordedOn,
      ],
      set: {
        weight: validated.weight.toFixed(2),
        updatedAt: new Date(),
      },
    });

  revalidatePath("/progress");
}

export async function deleteBodyweightEntry(entryId: string) {
  const user = await requireUser();

  await db
    .delete(bodyweightEntries)
    .where(
      and(
        eq(bodyweightEntries.id, entryId),
        eq(bodyweightEntries.profileId, user.id),
      ),
    );

  revalidatePath("/progress");
}
