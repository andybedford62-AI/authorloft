// "Standard start": every new account — and any Free author who opts in — gets
// the Standard plan free for N days (30), once per account. Since Dec 2 2026
// this is the normal sign-up process, always on. A holiday label (e.g.
// "Christmas Special") can be layered on top with its own end date; after it
// the plain "30-day Standard start" name and navy/gold styling come back. It reuses the
// trial machinery: Author.trialPlanId/trialEndsAt, cron/expire-trials moves them
// to Free on the end date, and plan-downgrade.ts unpublishes (never deletes)
// anything over the Free limits after a further 30-day notice period.
//
// Openness is the point: the end date is shown at sign-up, in the Terms box,
// in the setup window, in a banner on every admin page, on the "What changes"
// page (/admin/plan-change), and in the reminder emails.
// Plan: docs/STANDARD_START_PLAN.md.

export const DAY_MS = 24 * 60 * 60 * 1000;
export const DEFAULT_OFFER_NAME = "30-day Standard start";

export type StandardStartConfig = {
  standardStartDays: number | null;
  standardStartOfferEndsAt: Date | null;
  standardStartName: string | null;
  /** When the holiday label stops showing (null = shows until changed). */
  standardStartNameEndsAt?: Date | null;
};

/** The name authors see right now: the holiday label while it runs, else the plain name. */
export function offerDisplayName(
  config: Pick<StandardStartConfig, "standardStartName" | "standardStartNameEndsAt"> | null,
  now = new Date(),
): string {
  const label = config?.standardStartName?.trim();
  const ends = config?.standardStartNameEndsAt ?? null;
  if (!label || (ends && now.getTime() > ends.getTime())) return DEFAULT_OFFER_NAME;
  return label;
}

export type StandardStartOffer = {
  name: string;
  days: number;
  /** Last moment a sign-up or opt-in qualifies (null = open-ended). */
  offerEndsAt: Date | null;
};

/** The offer if it's switched on and still open at `now`, else null. */
export function activeOffer(config: StandardStartConfig | null, now = new Date()): StandardStartOffer | null {
  const days = config?.standardStartDays ?? null;
  if (!days || days < 1) return null;
  const offerEndsAt = config?.standardStartOfferEndsAt ?? null;
  if (offerEndsAt && now.getTime() > offerEndsAt.getTime()) return null;
  return { name: offerDisplayName(config, now), days, offerEndsAt };
}

/** When a period started at `start` ends. */
export function periodEndsAt(start: Date, days: number): Date {
  return new Date(start.getTime() + days * DAY_MS);
}

export type OptInCandidate = {
  planTier: string | null;            // effective plan tier (null = no plan = Free)
  trialEndsAt: Date | null;
  standardStartUsedAt: Date | null;
  hasSubscription: boolean;
};

/** Once per account, only for Free authors who aren't paying or already on a trial. */
export function canStartStandardPeriod(a: OptInCandidate): boolean {
  return (a.planTier ?? "FREE") === "FREE" && !a.trialEndsAt && !a.standardStartUsedAt && !a.hasSubscription;
}

/** "January 1, 2027" — dates are shown in US Central (the business's time zone). */
export function formatOfferDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Chicago" });
}

export function daysLeft(endsAt: Date, now = new Date()): number {
  return Math.max(0, Math.ceil((endsAt.getTime() - now.getTime()) / DAY_MS));
}
