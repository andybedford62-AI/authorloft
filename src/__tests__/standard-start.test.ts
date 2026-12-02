import { describe, it, expect, vi, beforeEach } from "vitest";

// Standard-start promotion (Christmas Special): Standard free for N days, once
// per account, then back to Free automatically, with honest notices.

const sysFind        = vi.fn();
const authorFind     = vi.fn();
const authorFindMany = vi.fn();
const authorUpdate   = vi.fn();
const authorUpdMany  = vi.fn();
const planFindFirst  = vi.fn();
const posthog        = vi.fn();
const warnEmail      = vi.fn();
const endedEmail     = vi.fn();
const impersonating  = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: {
    systemConfig: { findUnique: (...a: unknown[]) => sysFind(...a) },
    author: {
      findUnique: (...a: unknown[]) => authorFind(...a),
      findMany:   (...a: unknown[]) => authorFindMany(...a),
      update:     (...a: unknown[]) => authorUpdate(...a),
      updateMany: (...a: unknown[]) => authorUpdMany(...a),
    },
    plan: { findFirst: (...a: unknown[]) => planFindFirst(...a) },
  },
}));
vi.mock("@/lib/posthog", () => ({ capturePostHog: (...a: unknown[]) => posthog(...a) }));
vi.mock("@/lib/mailer", () => ({
  sendTrialExpiryWarningEmail: (...a: unknown[]) => { warnEmail(...a); return Promise.resolve(); },
  sendTrialEndedEmail:         (...a: unknown[]) => { endedEmail(...a); return Promise.resolve(); },
}));
vi.mock("@/lib/author-queries", () => ({ getAuthorQualifiesForMusicPalette: vi.fn().mockResolvedValue(false) }));
vi.mock("@/lib/move-to-free", async (orig) => ({
  ...(await orig<typeof import("@/lib/move-to-free")>()),
  previewMoveToFree: vi.fn().mockResolvedValue(null),
}));
vi.mock("@/lib/admin-auth", () => ({
  getAdminAuthorIdForApi: vi.fn().mockResolvedValue("a1"),
  isImpersonating: () => impersonating(),
}));

import { activeOffer, canStartStandardPeriod, offerDisplayName, periodEndsAt, DAY_MS } from "@/lib/standard-start";
import { startStandardPeriod } from "@/lib/standard-start-server";
import { describeMoveToFree, isEmptyPreview } from "@/lib/move-to-free";
import { runTrialExpiry } from "@/lib/trial-expiry";
import { POST as optIn } from "@/app/api/admin/standard-start/route";

const NOW = new Date("2026-12-10T12:00:00Z");
const ON  = { standardStartDays: 30, standardStartOfferEndsAt: new Date("2027-01-07T05:59:59Z"), standardStartName: "Christmas Special" };
const FREE_AUTHOR = { trialEndsAt: null, standardStartUsedAt: null, plan: { tier: "FREE" }, subscription: null };

beforeEach(() => {
  [sysFind, authorFind, authorFindMany, authorUpdate, authorUpdMany, planFindFirst, posthog, warnEmail, endedEmail, impersonating]
    .forEach((m) => m.mockReset());
  authorUpdate.mockResolvedValue({});
  planFindFirst.mockResolvedValue({ id: "std-plan" });
  impersonating.mockResolvedValue(false);
});

describe("activeOffer", () => {
  it("is off when no days are set", () => {
    expect(activeOffer({ standardStartDays: null, standardStartOfferEndsAt: null, standardStartName: null }, NOW)).toBeNull();
  });
  it("is on inside the window, with its name", () => {
    expect(activeOffer(ON, NOW)).toMatchObject({ name: "Christmas Special", days: 30 });
  });
  it("closes after the last day", () => {
    expect(activeOffer(ON, new Date("2027-01-07T06:00:00Z"))).toBeNull();
  });
});

describe("always-on offer with a holiday name that reverts by itself", () => {
  const ALWAYS = {
    standardStartDays: 30, standardStartOfferEndsAt: null,
    standardStartName: "Christmas Special", standardStartNameEndsAt: new Date("2027-01-07T05:59:59Z"),
  };
  it("shows the holiday name until its date", () => {
    expect(activeOffer(ALWAYS, NOW)?.name).toBe("Christmas Special");
  });
  it("after the date: still on, plain name", () => {
    const later = new Date("2027-02-01T00:00:00Z");
    expect(activeOffer(ALWAYS, later)).toMatchObject({ name: "30-day Standard start", days: 30, offerEndsAt: null });
  });
  it("no holiday name → plain name", () => {
    expect(offerDisplayName({ standardStartName: null, standardStartNameEndsAt: null }, NOW)).toBe("30-day Standard start");
  });
  it("a holiday name with no end date stays until changed", () => {
    expect(offerDisplayName({ standardStartName: "Spring Special", standardStartNameEndsAt: null }, new Date("2030-01-01"))).toBe("Spring Special");
  });
});

describe("canStartStandardPeriod — once, Free only", () => {
  const base = { planTier: "FREE", trialEndsAt: null, standardStartUsedAt: null, hasSubscription: false };
  it("a Free author qualifies", () => expect(canStartStandardPeriod(base)).toBe(true));
  it("not twice", () => expect(canStartStandardPeriod({ ...base, standardStartUsedAt: NOW })).toBe(false));
  it("not while on a trial", () => expect(canStartStandardPeriod({ ...base, trialEndsAt: NOW })).toBe(false));
  it("not a paying author", () => expect(canStartStandardPeriod({ ...base, hasSubscription: true })).toBe(false));
  it("not a Standard author", () => expect(canStartStandardPeriod({ ...base, planTier: "STANDARD" })).toBe(false));
});

describe("startStandardPeriod", () => {
  it("does nothing when the offer is off", async () => {
    sysFind.mockResolvedValue(null);
    expect(await startStandardPeriod("a1", "signup", NOW)).toBeNull();
    expect(authorUpdMany).not.toHaveBeenCalled();
  });

  it("puts a Free author on Standard for 30 days, guarded so it can only happen once", async () => {
    sysFind.mockResolvedValue(ON);
    authorFind.mockResolvedValue(FREE_AUTHOR);
    authorUpdMany.mockResolvedValue({ count: 1 });
    const endsAt = await startStandardPeriod("a1", "signup", NOW);
    expect(endsAt?.getTime()).toBe(NOW.getTime() + 30 * DAY_MS);
    const call = authorUpdMany.mock.calls[0][0];
    expect(call.where).toEqual({ id: "a1", standardStartUsedAt: null, trialEndsAt: null });
    expect(call.data).toMatchObject({ planId: "std-plan", trialPlanId: "std-plan", trialStartsAt: NOW, standardStartUsedAt: NOW, trialEndsAt: endsAt });
    expect(posthog).toHaveBeenCalledWith("a1", "standard_start_began", expect.objectContaining({ source: "signup" }));
  });

  it("returns null when a second request lost the race (updateMany matched nothing)", async () => {
    sysFind.mockResolvedValue(ON);
    authorFind.mockResolvedValue(FREE_AUTHOR);
    authorUpdMany.mockResolvedValue({ count: 0 });
    expect(await startStandardPeriod("a1", "opt_in", NOW)).toBeNull();
    expect(posthog).not.toHaveBeenCalled();
  });

  it("refuses an author who already used it", async () => {
    sysFind.mockResolvedValue(ON);
    authorFind.mockResolvedValue({ ...FREE_AUTHOR, standardStartUsedAt: new Date("2026-12-01") });
    expect(await startStandardPeriod("a1", "opt_in", NOW)).toBeNull();
    expect(authorUpdMany).not.toHaveBeenCalled();
  });
});

describe("opt-in API", () => {
  it("a super admin impersonating can't start it for the author", async () => {
    impersonating.mockResolvedValue(true);
    expect((await optIn()).status).toBe(403);
    expect(authorUpdMany).not.toHaveBeenCalled();
  });
  it("409 when the author doesn't qualify", async () => {
    sysFind.mockResolvedValue(ON);
    authorFind.mockResolvedValue({ ...FREE_AUTHOR, subscription: { id: "s" } });
    expect((await optIn()).status).toBe(409);
  });
  it("starts it for a qualifying Free author", async () => {
    sysFind.mockResolvedValue(ON);
    authorFind.mockResolvedValue(FREE_AUTHOR);
    authorUpdMany.mockResolvedValue({ count: 1 });
    const res = await optIn();
    expect(res.status).toBe(200);
    expect((await res.json()).trialEndsAt).toBeTruthy();
  });
});

describe("describeMoveToFree — the notice matches what happens", () => {
  it("says over-limit books are unpublished on the date, not deleted", () => {
    const lines = describeMoveToFree(
      { over: [{ kind: "books", count: 8, limit: 5 }], customDomain: "me.com", theme: { from: "Cinematic", to: "Modern Minimal" }, lostFeatures: ["Bundles"], musicListsOverTrackCap: null },
      "February 5, 2027",
    );
    const text = lines.join("\n");
    expect(text).toContain("3 books will be unpublished on February 5, 2027 — not deleted");
    expect(text).toContain("Cinematic to Modern Minimal");
    expect(text).toContain("me.com");
    expect(text).toContain("Bundles");
  });
  it("an empty preview has nothing to say", () => {
    const p = { over: [], customDomain: null, theme: null, lostFeatures: [], musicListsOverTrackCap: null };
    expect(isEmptyPreview(p)).toBe(true);
    expect(describeMoveToFree(p, "x")).toEqual([]);
  });
});

describe("trial expiry names the promotion only for promo trials", () => {
  const started = new Date("2026-12-01T00:00:00Z");
  const promoAuthor = {
    id: "p", email: "p@x.com", name: "P", displayName: null, siteTheme: null,
    trialStartsAt: started, standardStartUsedAt: started, trialEndsAt: periodEndsAt(started, 30),
    trialPlan: { name: "Standard" }, subscription: null,
  };

  it("7-day warning carries the offer name for a Christmas Special author", async () => {
    sysFind.mockResolvedValue({ standardStartName: "Christmas Special" });
    authorFindMany.mockResolvedValueOnce([promoAuthor]).mockResolvedValueOnce([]);
    await runTrialExpiry({ now: new Date(promoAuthor.trialEndsAt.getTime() - 7.5 * DAY_MS) });
    expect(warnEmail.mock.calls[0][0]).toMatchObject({ offerName: "Christmas Special" });
  });

  it("after the holiday name ends, emails use the plain name", async () => {
    sysFind.mockResolvedValue({ standardStartName: "Christmas Special", standardStartNameEndsAt: new Date("2027-01-07T05:59:59Z") });
    const ends = new Date("2027-02-10T12:00:00Z");
    authorFindMany.mockResolvedValueOnce([{ ...promoAuthor, trialEndsAt: ends }]).mockResolvedValueOnce([]);
    await runTrialExpiry({ now: new Date(ends.getTime() - 7.5 * DAY_MS) });
    expect(warnEmail.mock.calls[0][0]).toMatchObject({ offerName: "30-day Standard start" });
  });

  it("a hand-granted trial isn't called the Christmas Special", async () => {
    sysFind.mockResolvedValue({ standardStartName: "Christmas Special" });
    authorFindMany.mockResolvedValueOnce([]).mockResolvedValueOnce([
      { ...promoAuthor, standardStartUsedAt: null, trialEndsAt: new Date(NOW.getTime() - 1000) },
    ]);
    const r = await runTrialExpiry({ now: NOW });
    expect(r.expired).toBe(1);
    expect(endedEmail.mock.calls[0][0]).toMatchObject({ offerName: null });
    expect(authorUpdate.mock.calls.at(-1)![0].data).toMatchObject({ trialEndsAt: null, trialPlanId: null });
  });
});
