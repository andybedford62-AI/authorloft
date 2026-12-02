// Shared rules for time-limited plan trials (Author.trialPlanId / trialEndsAt).
//
// A trial switches Author.planId to the trial plan; cron/expire-trials moves the
// author back to Free on trialEndsAt. If the author starts paying during the
// trial, the trial must end there — before Dec 2026 it didn't, so the cron
// would have moved a paying subscriber to Free on the old trial end date.

/** Prisma `data` that ends a trial without touching the author's plan. */
export const TRIAL_CLEARED = {
  trialPlanId:               null,
  trialStartsAt:             null,
  trialEndsAt:               null,
  trialExpiryReminderSentAt: null,
} as const;

/** True when the author has a live paid subscription (an AuthorSubscription row
 *  exists only while the Stripe subscription does — it's deleted on cancel). */
export function isPayingAuthor(author: { subscription: { status: string } | null }): boolean {
  return !!author.subscription && author.subscription.status !== "canceled";
}

/** Prisma `data` for ending a paying author's trial: back to the plan they pay
 *  for (a trial of a higher plan must not outlive its end date). */
export function endTrialForPayingAuthor(subscription: { planId: string }) {
  return { planId: subscription.planId, ...TRIAL_CLEARED };
}
