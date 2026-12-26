import Link from "next/link";

import { AppShell } from "@/components/layout/AppShell";
import { BodyMeasurementsTracker } from "@/components/progress/BodyMeasurementsTracker";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth/require-user";
import { getBodyMeasurementEntries } from "@/lib/db/queries/body-measurements";

export default async function BodyMeasurementsPage() {
  const user = await requireUser();
  const entries = await getBodyMeasurementEntries(user.id);

  return (
    <AppShell>
      <Container className="py-10">
        <Link
          href="/progress"
          className="text-sm font-medium text-muted transition-colors hover:text-foreground"
        >
          ← Back to bodyweight
        </Link>
        <header className="mt-5">
          <p className="text-sm font-medium text-muted">Progress engine</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight">
            Body measurements
          </h1>
          <p className="mt-3 max-w-2xl text-muted">
            Track measurements over time to see how your body is changing.
            Record in centimeters. Your entries are private to your account.
          </p>
        </header>

        <BodyMeasurementsTracker
          entries={entries.map((entry) => ({
            ...entry,
            neck: entry.neck === null ? null : Number(entry.neck),
            shoulders: entry.shoulders === null ? null : Number(entry.shoulders),
            chest: entry.chest === null ? null : Number(entry.chest),
            leftArm: entry.leftArm === null ? null : Number(entry.leftArm),
            rightArm: entry.rightArm === null ? null : Number(entry.rightArm),
            waist: entry.waist === null ? null : Number(entry.waist),
            hips: entry.hips === null ? null : Number(entry.hips),
            leftThigh: entry.leftThigh === null ? null : Number(entry.leftThigh),
            rightThigh: entry.rightThigh === null ? null : Number(entry.rightThigh),
            leftCalf: entry.leftCalf === null ? null : Number(entry.leftCalf),
            rightCalf: entry.rightCalf === null ? null : Number(entry.rightCalf),
          }))}
          today={new Date().toISOString().slice(0, 10)}
        />
      </Container>
    </AppShell>
  );
}
