import { describe, it, expect, vi, beforeEach } from "vitest";

// A trial switches Author.planId to the trial plan and cron/expire-trials moves
// the author to Free on trialEndsAt. Before Dec 2026, subscribing during a trial
// left the trial in place, so the cron would have moved a PAYING author to Free.

// ── mocks ─────────────────────────────────────────────────────────────────────
const authorUpdate   = vi.fn();
const authorFindMany = vi.fn();
const subFindUnique  = vi.fn();
const trialEnded     = vi.fn();
const trialWarning   = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: {
    author: {
      update:     (...a: unknown[]) => authorUpdate(...a),
      updateMany: vi.fn().mockResolvedValue({}),
      findMany:   (...a: unknown[]) => authorFindMany(...a),
      findUnique: vi.fn().mockResolvedValue(null),
    },
    plan: {
      findFirst:  vi.fn().mockResolvedValue({ id: "free-plan" }),
      findUnique: vi.fn().mockResolvedValue(null),
    },
    authorSubscription: {
      upsert:     vi.fn().mockResolvedValue({}),
      updateMany: vi.fn().mockResolvedValue({}),
      findUnique: (...a: unknown[]) => subFindUnique(...a),
    },
    stripeEvent: { create: vi.fn().mockResolvedValue({}) },
    systemConfig: { findUnique: vi.fn().mockResolvedValue(null) },
  },
}));
vi.mock("@/lib/move-to-free", () => ({
  FREE_FALLBACK_THEME: "modern-minimal",
  GRACE_DAYS: 30,
  previewMoveToFree: vi.fn().mockResolvedValue(null),
  describeMoveToFree: vi.fn().mockReturnValue([]),
}));
vi.mock("@/lib/mailer", () => ({
  sendTrialEndedEmail:          (...a: unknown[]) => { trialEnded(...a); return Promise.resolve(); },
  sendTrialExpiryWarningEmail:  (...a: unknown[]) => { trialWarning(...a); return Promise.resolve(); },
  sendSubscriptionWelcomeEmail: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/lib/author-queries", () => ({ getAuthorQualifiesForMusicPalette: vi.fn().mockResolvedValue(false) }));
vi.mock("@/lib/plan-downgrade", () => ({ reconcileAuthor: vi.fn().mockResolvedValue({}) }));
vi.mock("@/lib/super-admin-auth", () => ({ requireSuperAdminId: vi.fn().mockResolvedValue("sa") }));
vi.mock("@heycatch/sdk", () => ({ analytics: { init: vi.fn(), trackEvent: vi.fn() } }));
vi.mock("@/lib/stripe", () => ({
  generateDownloadExpiry: vi.fn(),
  stripe: {
    webhooks: { constructEvent: (body: string) => JSON.parse(body) },
    subscriptions: {
      retrieve: vi.fn().mockResolvedValue({
        customer: "cus_1",
        items: { data: [{ price: { id: "price_std", recurring: { interval: "month" } } }] },
      }),
    },
  },
}));

process.env.CRON_SECRET = "cron";
process.env.STRIPE_WEBHOOK_SECRET = "whsec";

import { GET as expireTrials } from "@/app/api/cron/expire-trials/route";
import { POST as stripeWebhook } from "@/app/api/stripe/webhook/route";
import { POST as superAdminTrial } from "@/app/api/super-admin/authors/[id]/trial/route";

const past = new Date(Date.now() - 60_000);
const runCron = () =>
  expireTrials(new Request("http://x", { headers: { authorization: "Bearer cron" } }) as never);

beforeEach(() => {
  [authorUpdate, authorFindMany, subFindUnique, trialEnded, trialWarning].forEach((m) => m.mockReset());
  authorUpdate.mockResolvedValue({});
});

describe("Stripe webhook: subscribing ends any trial", () => {
  it("checkout for a plan clears the trial fields on the author", async () => {
    const event = {
      id: "evt_1",
      type: "checkout.session.completed",
      data: { object: { metadata: { type: "plan_subscription", authorId: "a1" }, subscription: "sub_1", customer: "cus_1" } },
    };
    const res = await stripeWebhook(
      new Request("http://x", { method: "POST", body: JSON.stringify(event), headers: { "stripe-signature": "s" } }) as never,
    );
    expect(res.status).toBe(200);
    const first = authorUpdate.mock.calls[0][0];
    expect(first.where).toEqual({ id: "a1" });
    expect(first.data).toMatchObject({ stripeSubscriptionId: "sub_1", trialPlanId: null, trialEndsAt: null });
  });
});

describe("cron/expire-trials", () => {
  it("never moves a paying author to Free: back to the plan they pay for, no email", async () => {
    authorFindMany
      .mockResolvedValueOnce([]) // pass 1: no warnings due
      .mockResolvedValueOnce([{
        id: "paying", email: "p@x.com", name: "P", displayName: null, siteTheme: "thriller-noir", baseTheme: null,
        trialPlan: { name: "Premium" }, subscription: { status: "active", planId: "std-plan" },
      }]);
    const body = await (await runCron()).json();
    expect(body).toMatchObject({ expired: 0, clearedPaying: 1 });
    expect(authorUpdate).toHaveBeenCalledTimes(1);
    expect(authorUpdate.mock.calls[0][0].data).toMatchObject({ planId: "std-plan", trialEndsAt: null, trialPlanId: null });
    expect(trialEnded).not.toHaveBeenCalled();
  });

  it("a paying author gets no 'trial ends soon' warning", async () => {
    authorFindMany
      .mockResolvedValueOnce([{
        id: "paying", email: "p@x.com", name: "P", displayName: null, trialEndsAt: new Date(Date.now() + 7.5 * 864e5),
        trialPlan: { name: "Standard" }, subscription: { status: "active", planId: "std-plan" },
      }])
      .mockResolvedValueOnce([]);
    await runCron();
    expect(trialWarning).not.toHaveBeenCalled();
  });

  it("an author who isn't paying still moves to Free when the trial ends", async () => {
    authorFindMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{
        id: "free", email: "f@x.com", name: "F", displayName: null, siteTheme: null, baseTheme: null,
        trialPlan: { name: "Standard" }, subscription: null, trialEndsAt: past,
      }]);
    const body = await (await runCron()).json();
    expect(body).toMatchObject({ expired: 1, clearedPaying: 0 });
    expect(authorUpdate.mock.calls[0][0].data).toMatchObject({ planId: "free-plan", trialEndsAt: null });
    expect(trialEnded).toHaveBeenCalledTimes(1);
  });
});

describe("Super Admin: clearing a trial", () => {
  const clear = () =>
    superAdminTrial(
      new Request("http://x", { method: "POST", body: JSON.stringify({ planId: null }) }),
      { params: Promise.resolve({ id: "a1" }) },
    );

  it("a paying author goes back to their paid plan, not Free", async () => {
    subFindUnique.mockResolvedValue({ planId: "std-plan" });
    await clear();
    expect(authorUpdate.mock.calls[0][0].data).toMatchObject({ planId: "std-plan", trialEndsAt: null });
  });

  it("a non-paying author goes to Free", async () => {
    subFindUnique.mockResolvedValue(null);
    await clear();
    expect(authorUpdate.mock.calls[0][0].data).toMatchObject({ planId: "free-plan", trialEndsAt: null });
  });
});
