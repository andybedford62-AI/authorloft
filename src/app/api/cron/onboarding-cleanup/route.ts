import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendOnboardingEarlyReminderEmail, sendOnboardingReminderEmail } from "@/lib/mailer";

/**
 * GET /api/cron/onboarding-cleanup
 * Called by Vercel Cron nightly (see vercel.json).
 *
 * Two passes (authors who haven't added any content yet):
 *  1. Day-3 early reminder — verified email 3–4 days ago, no early reminder sent yet.
 *  2. Day-7 reminder — verified email 7–8 days ago, no day-7 reminder sent yet.
 *
 * Accounts are never deleted here. A day-14 delete pass was removed Dec 3 2026
 * (onboarding plan item 7): it had been failing on the ImpersonationLog foreign
 * key since September, and keeping stalled accounts costs nothing while Andy
 * follows them up personally. The route name is kept so vercel.json and the
 * CRON_SECRET setup don't change.
 *
 * Super-admin accounts are always excluded.
 */
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now   = new Date();
  const day3  = new Date(now.getTime() - 3  * 24 * 60 * 60 * 1000);
  const day4  = new Date(now.getTime() - 4  * 24 * 60 * 60 * 1000);
  const day7  = new Date(now.getTime() - 7  * 24 * 60 * 60 * 1000);
  const day8  = new Date(now.getTime() - 8  * 24 * 60 * 60 * 1000);

  // ── Pass 1: Send day-3 early reminder ────────────────────────────────────────
  const needsEarlyReminder = await prisma.author.findMany({
    where: {
      isSuperAdmin:                  false,
      onboardingCompletedAt:         null,
      onboardingEarlyReminderSentAt: null,
      emailVerified:                 { gte: day4, lte: day3 },
      books:                         { none: {} },
    },
    select: { id: true, email: true, name: true, displayName: true, slug: true, creatorType: true },
  });

  let earlyReminded = 0;
  for (const author of needsEarlyReminder) {
    const name = author.displayName || author.name;
    sendOnboardingEarlyReminderEmail(author.email, name, author.slug, author.creatorType)
      .catch((e) => console.error(`[cron/onboarding-cleanup] Early reminder failed for ${author.id}:`, e));

    await prisma.author.update({
      where: { id: author.id },
      data:  { onboardingEarlyReminderSentAt: now },
    });
    earlyReminded++;
  }

  // ── Pass 2: Send day-7 reminder ──────────────────────────────────────────────
  const needsReminder = await prisma.author.findMany({
    where: {
      isSuperAdmin:             false,
      onboardingCompletedAt:    null,
      onboardingReminderSentAt: null,
      emailVerified:            { gte: day8, lte: day7 },
      books:                    { none: {} },
    },
    select: { id: true, email: true, name: true, displayName: true, slug: true, creatorType: true },
  });

  let reminded = 0;
  for (const author of needsReminder) {
    const name = author.displayName || author.name;
    sendOnboardingReminderEmail(author.email, name, author.slug, author.creatorType)
      .catch((e) => console.error(`[cron/onboarding-cleanup] Reminder email failed for ${author.id}:`, e));

    await prisma.author.update({
      where: { id: author.id },
      data:  { onboardingReminderSentAt: now },
    });
    reminded++;
  }

  console.log(
    `[cron/onboarding-cleanup] earlyReminded=${earlyReminded} reminded=${reminded}`
  );

  return NextResponse.json({ ok: true, earlyReminded, reminded });
}
