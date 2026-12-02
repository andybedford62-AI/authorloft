import { describe, it, expect, vi, beforeEach } from "vitest";

const findUnique = vi.fn();
vi.mock("@/lib/db", () => ({ prisma: { planFeatureConfig: { findUnique: (...a: unknown[]) => findUnique(...a) } } }));

import { checkFeatureAccess } from "@/lib/feature-gates-server";
import { DEFAULT_GATES, FEATURE_PLAN_MAP } from "@/lib/feature-gates";
import { BOOK_PROMO_GATE, bookPromoLockedMessage } from "@/lib/press-kit-access";
import { NAV_GROUPS } from "@/lib/admin-nav-groups";
import { buildFeatureRows } from "@/components/marketing/feature-matrix";

const savedGates = (gates: Record<string, string> | null) =>
  findUnique.mockResolvedValue(gates ? { id: "singleton", gates } : null);

describe("Book Promo gate", () => {
  beforeEach(() => findUnique.mockReset());

  it("has its own key, defaulting to STANDARD, with no Plan field cascade", () => {
    expect(DEFAULT_GATES[BOOK_PROMO_GATE]).toBe("STANDARD");
    expect(FEATURE_PLAN_MAP[BOOK_PROMO_GATE]).toBeNull();
  });

  it("nav item uses its own gate, not Media Kit's", () => {
    const item = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.href === BOOK_PROMO_GATE);
    expect(item).toBeDefined();
    expect(item!.gateKey ?? item!.href).toBe(BOOK_PROMO_GATE);
  });

  it("falls back to STANDARD when nothing is saved: FREE blocked, paid allowed", async () => {
    savedGates(null);
    expect(await checkFeatureAccess(BOOK_PROMO_GATE, "FREE")).toEqual({ allowed: false, required: "STANDARD" });
    expect((await checkFeatureAccess(BOOK_PROMO_GATE, "STANDARD")).allowed).toBe(true);
    expect((await checkFeatureAccess(BOOK_PROMO_GATE, "PREMIUM")).allowed).toBe(true);
    expect((await checkFeatureAccess(BOOK_PROMO_GATE, null)).allowed).toBe(false);
  });

  it("follows the Super Admin setting, independent of Media Kit", async () => {
    savedGates({ "/admin/media-kit": "FREE", [BOOK_PROMO_GATE]: "PREMIUM" });
    expect((await checkFeatureAccess(BOOK_PROMO_GATE, "STANDARD")).allowed).toBe(false);
    expect((await checkFeatureAccess(BOOK_PROMO_GATE, "PREMIUM")).allowed).toBe(true);
  });

  it("DISABLED blocks every tier", async () => {
    savedGates({ [BOOK_PROMO_GATE]: "DISABLED" });
    expect((await checkFeatureAccess(BOOK_PROMO_GATE, "PREMIUM")).allowed).toBe(false);
  });

  it("/features row follows the gate tier", () => {
    const row = (tier?: string) =>
      buildFeatureRows([], 20, tier).flatMap((r) => r.features).find((f) => f.name.startsWith("Book Promo"))!.tiers;
    expect(row()).toEqual({ FREE: "—", STANDARD: "✓", PREMIUM: "✓" });
    expect(row("PREMIUM")).toEqual({ FREE: "—", STANDARD: "—", PREMIUM: "✓" });
    expect(row("DISABLED")).toEqual({ FREE: "—", STANDARD: "—", PREMIUM: "—" });
  });

  it("locked message names the required tier", () => {
    expect(bookPromoLockedMessage("STANDARD")).toBe("Book Promo requires a Standard plan or higher.");
    expect(bookPromoLockedMessage("PREMIUM")).toBe("Book Promo requires a Premium plan or higher.");
    expect(bookPromoLockedMessage("DISABLED")).toBe("Book Promo is not available right now.");
  });
});
