import { asc, desc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { bodyweightEntries } from "@/lib/db/schema";

export async function getBodyweightEntries(profileId: string) {
  return db
    .select({
      id: bodyweightEntries.id,
      weight: bodyweightEntries.weight,
      recordedOn: bodyweightEntries.recordedOn,
    })
    .from(bodyweightEntries)
    .where(eq(bodyweightEntries.profileId, profileId))
    .orderBy(asc(bodyweightEntries.recordedOn));
}

export async function getLatestBodyweight(profileId: string) {
  const [entry] = await db
    .select({
      weight: bodyweightEntries.weight,
      recordedOn: bodyweightEntries.recordedOn,
    })
    .from(bodyweightEntries)
    .where(eq(bodyweightEntries.profileId, profileId))
    .orderBy(desc(bodyweightEntries.recordedOn))
    .limit(1);

  return entry ?? null;
}
