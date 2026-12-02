import { describe, it, expect, vi, beforeEach } from "vitest";

// ── mocks for the dismiss route ───────────────────────────────────────────────
const authorId = vi.fn();
const impersonating = vi.fn();
const findUnique = vi.fn();
const upsert = vi.fn();
vi.mock("@/lib/admin-auth", () => ({
  getAdminAuthorIdForApi: () => authorId(),
  isImpersonating: () => impersonating(),
}));
vi.mock("@/lib/db", () => ({
  prisma: {
    announcement: { findUnique: (...a: unknown[]) => findUnique(...a) },
    announcementDismissal: { upsert: (...a: unknown[]) => upsert(...a) },
  },
}));

import {
  DEFAULT_DURATION_DAYS, announcementSchema, announcementStatus, effectiveEnd, isAllowedCtaUrl, pickAnnouncement,
} from "@/lib/announcements";
import { POST as dismiss } from "@/app/api/admin/announcements/[id]/dismiss/route";

const day = 86_400_000;
const now = new Date("2026-12-02T12:00:00Z");
const ann = (over: Partial<{ id: string; tiers: string[]; isActive: boolean; startsAt: Date; endsAt: Date | null }> = {}) => ({
  id: "a", tiers: ["STANDARD", "PREMIUM"], isActive: true,
  startsAt: new Date(now.getTime() - day), endsAt: null as Date | null, ...over,
});

describe("timing", () => {
  it("no end date = 30 days after start", () => {
    const a = ann();
    expect(effectiveEnd(a).getTime() - a.startsAt.getTime()).toBe(DEFAULT_DURATION_DAYS * day);
  });

  it("status covers off, scheduled, live and ended", () => {
    expect(announcementStatus(ann({ isActive: false }), now)).toBe("off");
    expect(announcementStatus(ann({ startsAt: new Date(now.getTime() + day) }), now)).toBe("scheduled");
    expect(announcementStatus(ann(), now)).toBe("live");
    expect(announcementStatus(ann({ startsAt: new Date(now.getTime() - 31 * day) }), now)).toBe("ended");
    expect(announcementStatus(ann({ endsAt: new Date(now.getTime() - 1) }), now)).toBe("ended");
  });
});

describe("pickAnnouncement", () => {
  it("matches the plan tier only", () => {
    expect(pickAnnouncement([ann()], "FREE", [], now)).toBeNull();
    expect(pickAnnouncement([ann()], "STANDARD", [], now)?.id).toBe("a");
  });

  it("skips dismissed, off, scheduled and ended; newest live wins", () => {
    const list = [
      ann({ id: "old",  startsAt: new Date(now.getTime() - 5 * day) }),
      ann({ id: "new",  startsAt: new Date(now.getTime() - 1 * day) }),
      ann({ id: "off",  isActive: false, startsAt: now }),
      ann({ id: "soon", startsAt: new Date(now.getTime() + day) }),
      ann({ id: "gone", startsAt: new Date(now.getTime() - 40 * day) }),
    ];
    expect(pickAnnouncement(list, "PREMIUM", [], now)?.id).toBe("new");
    expect(pickAnnouncement(list, "PREMIUM", ["new"], now)?.id).toBe("old");
    expect(pickAnnouncement(list, "PREMIUM", ["new", "old"], now)).toBeNull();
  });
});

describe("button link", () => {
  it("allows /admin paths and https only", () => {
    expect(isAllowedCtaUrl("/admin/book-promo")).toBe(true);
    expect(isAllowedCtaUrl("https://www.authorloft.com/pricing")).toBe(true);
    expect(isAllowedCtaUrl("http://example.com")).toBe(false);
    expect(isAllowedCtaUrl("javascript:alert(1)")).toBe(false);
    expect(isAllowedCtaUrl("//evil.com")).toBe(false);
    expect(isAllowedCtaUrl("/admin/x y")).toBe(false);
    expect(isAllowedCtaUrl("/login")).toBe(false);
  });
});

describe("announcementSchema", () => {
  const base = { title: " Book Promo ", body: "Make a one-page promo.", tiers: ["PREMIUM", "STANDARD"], startsAt: now.toISOString() };

  it("trims, orders tiers and defaults optional fields", () => {
    const r = announcementSchema.parse(base);
    expect(r.title).toBe("Book Promo");
    expect(r.tiers).toEqual(["STANDARD", "PREMIUM"]);
    expect(r).toMatchObject({ ctaLabel: null, ctaUrl: null, endsAt: null, isActive: true });
  });

  it("rejects missing plans, half a button, bad links and end before start", () => {
    expect(announcementSchema.safeParse({ ...base, tiers: [] }).success).toBe(false);
    expect(announcementSchema.safeParse({ ...base, ctaLabel: "Try it" }).success).toBe(false);
    expect(announcementSchema.safeParse({ ...base, ctaLabel: "Go", ctaUrl: "http://x.com" }).success).toBe(false);
    expect(announcementSchema.safeParse({ ...base, endsAt: new Date(now.getTime() - day).toISOString() }).success).toBe(false);
    expect(announcementSchema.safeParse({ ...base, title: "x".repeat(81) }).success).toBe(false);
    expect(announcementSchema.safeParse({ ...base, ctaLabel: "Try it", ctaUrl: "/admin/book-promo" }).success).toBe(true);
  });
});

describe("dismiss route", () => {
  const call = () => dismiss(new Request("http://x") as never, { params: Promise.resolve({ id: "a1" }) });

  beforeEach(() => {
    [authorId, impersonating, findUnique, upsert].forEach((m) => m.mockReset());
    authorId.mockResolvedValue("author1");
    impersonating.mockResolvedValue(false);
    findUnique.mockResolvedValue({ id: "a1" });
    upsert.mockResolvedValue({});
  });

  it("401 when signed out", async () => {
    authorId.mockResolvedValue(null);
    expect((await call()).status).toBe(401);
  });

  it("records one dismissal per author", async () => {
    const res = await call();
    expect(await res.json()).toEqual({ ok: true, recorded: true });
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { announcementId_authorId: { announcementId: "a1", authorId: "author1" } },
    }));
  });

  it("does not record while a super admin is impersonating", async () => {
    impersonating.mockResolvedValue(true);
    expect(await (await call()).json()).toEqual({ ok: true, recorded: false });
    expect(upsert).not.toHaveBeenCalled();
  });

  it("404 for an unknown announcement", async () => {
    findUnique.mockResolvedValue(null);
    expect((await call()).status).toBe(404);
  });
});
