import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// ── mocks ─────────────────────────────────────────────────────────────────────
const authorId      = vi.fn();
const capture       = vi.fn();
const termsTicked   = vi.fn();
const findUnique    = vi.fn();
const create        = vi.fn();
const update        = vi.fn();

vi.mock("@/lib/admin-auth", () => ({ getAdminAuthorIdForApi: () => authorId() }));
vi.mock("@/lib/posthog", () => ({ capturePostHog: (...a: unknown[]) => capture(...a) }));
vi.mock("@/lib/google-terms-server", () => ({ googleTermsAcceptedFromCookie: () => termsTicked() }));
vi.mock("@/lib/mailer", () => ({
  sendWelcomeEmail: vi.fn().mockResolvedValue(undefined),
  sendNewSignupNotificationEmail: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/lib/db", () => ({
  prisma: {
    author: {
      findUnique: (...a: unknown[]) => findUnique(...a),
      create:     (...a: unknown[]) => create(...a),
      update:     (...a: unknown[]) => update(...a),
    },
    systemConfig: { findUnique: vi.fn().mockResolvedValue({ betaMode: false }) },
    plan:         { findFirst:  vi.fn().mockResolvedValue({ id: "free" }) },
  },
}));

import { onboardingPhaseOrder, onboardingProgressSteps } from "@/lib/onboarding-steps";
import { POST as onboardingEvent } from "@/app/api/admin/onboarding-event/route";
import { authOptions } from "@/lib/auth";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

// ── 1 + 3: setup window order ─────────────────────────────────────────────────
describe("setup window order", () => {
  it("content comes before the optional About you step, for every type", () => {
    expect(onboardingPhaseOrder("book")).toEqual(["type", "book", "about", "celebration"]);
    expect(onboardingPhaseOrder("course")).toEqual(["type", "course", "about", "celebration"]);
    expect(onboardingPhaseOrder(null)).toEqual(["type", "book", "about", "celebration"]);
  });

  it("music has its own step inside the window instead of leaving for the full form", () => {
    expect(onboardingPhaseOrder("music")).toEqual(["type", "music", "about", "celebration"]);
    const modal = read("src/components/admin/onboarding-guided-modal.tsx");
    expect(modal).not.toContain('router.push("/admin/music/new")');
    expect(modal).toContain('fetch("/api/admin/music"');
  });

  it("shows two numbered steps", () => {
    expect(onboardingProgressSteps("music")).toEqual(["music", "about"]);
  });

  it("the bio is optional: no minimum length and a Skip button", () => {
    const modal = read("src/components/admin/onboarding-guided-modal.tsx");
    expect(modal).not.toMatch(/at least 30 characters|Minimum 30 characters/);
    expect(modal).toContain("Skip for now");
  });
});

// ── 6: step events ───────────────────────────────────────────────────────────
describe("POST /api/admin/onboarding-event", () => {
  const call = (body: unknown) =>
    onboardingEvent(new Request("http://x", { method: "POST", body: JSON.stringify(body) }) as never);

  beforeEach(() => {
    authorId.mockReset().mockResolvedValue("a1");
    capture.mockReset();
  });

  it("401 when signed out", async () => {
    authorId.mockResolvedValue(null);
    expect((await call({ event: "onboarding_closed", step: "book" })).status).toBe(401);
    expect(capture).not.toHaveBeenCalled();
  });

  it("rejects unknown event or step names", async () => {
    expect((await call({ event: "anything", step: "book" })).status).toBe(400);
    expect((await call({ event: "onboarding_closed", step: "bio" })).status).toBe(400);
    expect(capture).not.toHaveBeenCalled();
  });

  it("sends only the fixed event, step and type to PostHog", async () => {
    const res = await call({ event: "onboarding_step_skipped", step: "about", creatorType: "music", bio: "secret" });
    expect(res.status).toBe(200);
    expect(capture).toHaveBeenCalledWith("a1", "onboarding_step_skipped", { step: "about", creator_type: "music" });
  });
});

// ── 2: Terms tick box on Google sign-up ──────────────────────────────────────
describe("Google sign-up records the Terms tick", () => {
  const signIn = (email = "new@example.com") =>
    authOptions.callbacks!.signIn!({
      user: { id: "g", email, name: "New Author" },
      account: { provider: "google", type: "oauth", providerAccountId: "g" },
    } as never);

  beforeEach(() => {
    [termsTicked, findUnique, create, update].forEach((m) => m.mockReset());
    findUnique.mockResolvedValue(null); // no existing account, slug free
    create.mockResolvedValue({ id: "new1" });
    update.mockResolvedValue({});
  });

  it("new account with the box ticked gets termsAcceptedAt (no /accept-terms page)", async () => {
    termsTicked.mockResolvedValue(true);
    expect(await signIn()).toBe(true);
    expect(create.mock.calls[0][0].data.termsAcceptedAt).toBeInstanceOf(Date);
  });

  it("without the tick (e.g. Google from the login page) nothing is recorded", async () => {
    termsTicked.mockResolvedValue(false);
    await signIn();
    expect(create.mock.calls[0][0].data).not.toHaveProperty("termsAcceptedAt");
  });

  it("an existing account stuck on Terms is unstuck by the tick, and an earlier date is never overwritten", async () => {
    termsTicked.mockResolvedValue(true);
    findUnique.mockResolvedValueOnce({ id: "old", emailVerified: new Date(), termsAcceptedAt: null });
    await signIn();
    expect(update.mock.calls[0][0].data.termsAcceptedAt).toBeInstanceOf(Date);

    update.mockClear();
    findUnique.mockResolvedValueOnce({ id: "old", emailVerified: new Date(), termsAcceptedAt: new Date("2026-01-01") });
    await signIn();
    expect(update.mock.calls[0][0].data).not.toHaveProperty("termsAcceptedAt");
  });

  it("the register page's Google button needs the box ticked first", () => {
    const page = read("src/app/(auth)/register/page.tsx");
    const google = page.slice(page.indexOf("Google sign-up"), page.indexOf("Sign up with Google"));
    expect(google).toContain("disabled={!termsAccepted}");
    expect(google).toContain("rememberGoogleTermsAccepted()");
    expect(page.indexOf('id="terms"')).toBeLessThan(page.indexOf("Sign up with Google"));
  });
});
