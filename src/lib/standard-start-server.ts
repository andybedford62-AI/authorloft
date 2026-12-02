import { prisma } from "./db";
import { capturePostHog } from "./posthog";
import { activeOffer, canStartStandardPeriod, periodEndsAt, type StandardStartOffer } from "./standard-start";

/** The live offer (null when switched off or past its last day). */
export async function getStandardStartOffer(now = new Date()): Promise<StandardStartOffer | null> {
  const config = await prisma.systemConfig.findUnique({
    where: { id: "main" },
    select: { standardStartDays: true, standardStartOfferEndsAt: true, standardStartName: true, standardStartNameEndsAt: true },
  });
  return activeOffer(config, now);
}

/**
 * Starts the author's one Standard period if the offer is open and they
 * qualify. Returns the end date, or null when nothing was started.
 * `source`: "signup" (new account) or "opt_in" (existing Free author clicked).
 */
export async function startStandardPeriod(
  authorId: string,
  source: "signup" | "opt_in",
  now = new Date(),
): Promise<Date | null> {
  const offer = await getStandardStartOffer(now);
  if (!offer) return null;

  const [author, standard] = await Promise.all([
    prisma.author.findUnique({
      where: { id: authorId },
      select: {
        trialEndsAt: true,
        standardStartUsedAt: true,
        plan: { select: { tier: true } },
        subscription: { select: { id: true } },
      },
    }),
    prisma.plan.findFirst({ where: { tier: "STANDARD", isActive: true }, select: { id: true } }),
  ]);
  if (!author || !standard) return null;
  if (!canStartStandardPeriod({
    planTier: author.plan?.tier ?? null,
    trialEndsAt: author.trialEndsAt,
    standardStartUsedAt: author.standardStartUsedAt,
    hasSubscription: !!author.subscription,
  })) return null;

  const endsAt = periodEndsAt(now, offer.days);
  // updateMany with the once-only guard in the WHERE, so a double click can't
  // start it twice.
  const { count } = await prisma.author.updateMany({
    where: { id: authorId, standardStartUsedAt: null, trialEndsAt: null },
    data: {
      planId: standard.id,
      trialPlanId: standard.id,
      trialStartsAt: now,
      trialEndsAt: endsAt,
      trialExpiryReminderSentAt: null,
      standardStartUsedAt: now,
    },
  });
  if (count === 0) return null;

  capturePostHog(authorId, "standard_start_began", { source, offer: offer.name, days: offer.days });
  return endsAt;
}
