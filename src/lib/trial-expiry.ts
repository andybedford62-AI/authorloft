// Trial expiry, shared by the daily cron (cron/expire-trials) and Super Admin's
// "Run plan checks now" for one author.
//
//  1. 7-day warning — trials ending in 7–8 days with no reminder sent yet.
//  2. Expire — trials past their end date move to Free.
//
// Paying authors (with a subscription) are never warned or moved to Free: at
// the end date they go back to the plan they pay for (see lib/trial.ts).
// Both emails carry the author's personal "what changes" list
// (lib/move-to-free.ts). Content over the Free limits is handled afterwards by
// plan-downgrade.ts (30-day notice, then unpublished — never deleted).

import { prisma } from "./db";
import { capturePostHog } from "./posthog";
import { sendTrialExpiryWarningEmail, sendTrialEndedEmail } from "./mailer";
import { isThemeAllowed } from "./themes";
import { getAuthorQualifiesForMusicPalette } from "./author-queries";
import { TRIAL_CLEARED, endTrialForPayingAuthor, isPayingAuthor } from "./trial";
import { FREE_FALLBACK_THEME, GRACE_DAYS, describeMoveToFree, previewMoveToFree } from "./move-to-free";
import { DAY_MS, offerDisplayName, formatOfferDate } from "./standard-start";

const SELECT = {
  id: true,
  email: true,
  name: true,
  displayName: true,
  siteTheme: true,
  trialStartsAt: true,
  trialEndsAt: true,
  standardStartUsedAt: true,
  trialPlan: { select: { name: true } },
  subscription: { select: { status: true, planId: true } },
} as const;

/** True when this trial is the author's Standard-start promotion (not a hand-granted trial). */
function isStandardStart(a: { trialStartsAt: Date | null; standardStartUsedAt: Date | null }) {
  return !!a.trialStartsAt && !!a.standardStartUsedAt && a.trialStartsAt.getTime() === a.standardStartUsedAt.getTime();
}

async function changesFor(authorId: string, graceEndsAt: Date): Promise<string[] | undefined> {
  try {
    const preview = await previewMoveToFree(authorId);
    return preview ? describeMoveToFree(preview, formatOfferDate(graceEndsAt)) : undefined;
  } catch (e) {
    console.error(`[trial-expiry] preview failed for ${authorId}:`, e);
    return undefined; // the email falls back to its general wording
  }
}

export async function runTrialExpiry(opts: { now?: Date; authorId?: string } = {}) {
  const now = opts.now ?? new Date();
  const only = opts.authorId ? { id: opts.authorId } : {};
  const config = await prisma.systemConfig.findUnique({ where: { id: "main" }, select: { standardStartName: true, standardStartNameEndsAt: true } });
  const offerName = offerDisplayName(config, now);

  // ── Pass 1: 7-day warning ──────────────────────────────────────────────────
  const needsWarning = await prisma.author.findMany({
    where: {
      ...only,
      trialEndsAt: { gte: new Date(now.getTime() + 7 * DAY_MS), lte: new Date(now.getTime() + 8 * DAY_MS) },
      trialExpiryReminderSentAt: null,
    },
    select: SELECT,
  });

  let warned = 0;
  for (const author of needsWarning) {
    // Paying: no warning. The trial runs to its end date (it may be a trial of
    // a higher plan); pass 2 ends it then.
    if (isPayingAuthor(author)) continue;
    if (!author.trialEndsAt || !author.trialPlan) continue;

    const changes = await changesFor(author.id, new Date(author.trialEndsAt.getTime() + GRACE_DAYS * DAY_MS));
    sendTrialExpiryWarningEmail({
      to:            author.email,
      authorName:    author.displayName || author.name,
      planName:      author.trialPlan.name,
      expiryDate:    author.trialEndsAt,
      daysRemaining: Math.round((author.trialEndsAt.getTime() - now.getTime()) / DAY_MS),
      offerName:     isStandardStart(author) ? offerName : null,
      changes,
    }).catch((e) => console.error(`[trial-expiry] Warning email failed for ${author.id}:`, e));

    await prisma.author.update({ where: { id: author.id }, data: { trialExpiryReminderSentAt: now } });
    warned++;
  }

  // ── Pass 2: expire ─────────────────────────────────────────────────────────
  const expired = await prisma.author.findMany({
    where: { ...only, trialEndsAt: { lt: now }, trialPlanId: { not: null } },
    select: SELECT,
  });
  const freePlan = await prisma.plan.findFirst({ where: { tier: "FREE" }, select: { id: true } });

  let expiredCount = 0;
  let clearedPaying = 0;
  for (const author of expired) {
    // Paying: back to the plan they pay for, no "ended" email.
    if (isPayingAuthor(author) && author.subscription) {
      await prisma.author.update({ where: { id: author.id }, data: endTrialForPayingAuthor(author.subscription) });
      clearedPaying++;
      continue;
    }

    const promo = isStandardStart(author);
    // Worked out before the move, while the author still has the trial plan.
    const changes = await changesFor(author.id, new Date(now.getTime() + GRACE_DAYS * DAY_MS));

    // Theme Free doesn't include → Modern Minimal (a music-content author keeps
    // their Music Genre Palette).
    if (author.siteTheme) {
      const hasMusicContent = await getAuthorQualifiesForMusicPalette(author.id, author.siteTheme, "FREE");
      if (!isThemeAllowed(author.siteTheme, "FREE", { hasMusicContent })) {
        await prisma.author.update({ where: { id: author.id }, data: { siteTheme: FREE_FALLBACK_THEME } }).catch(() => {});
      }
    }

    await prisma.author.update({
      where: { id: author.id },
      data: { planId: freePlan?.id ?? null, ...TRIAL_CLEARED },
    });

    sendTrialEndedEmail({
      to:         author.email,
      authorName: author.displayName || author.name,
      planName:   author.trialPlan?.name ?? "trial plan",
      offerName:  promo ? offerName : null,
      changes,
    }).catch((e) => console.error(`[trial-expiry] Ended email failed for ${author.id}:`, e));

    if (promo) capturePostHog(author.id, "standard_start_ended", { offer: offerName });
    expiredCount++;
  }

  return { warned, expired: expiredCount, clearedPaying };
}
