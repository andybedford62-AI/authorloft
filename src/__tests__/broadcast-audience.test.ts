import { describe, it, expect, vi, beforeEach } from "vitest";

const count = vi.fn();
vi.mock("@/lib/super-admin-auth", () => ({ requireSuperAdminId: async () => "sa1" }));
vi.mock("@/lib/db", () => ({ prisma: { author: { count: (...a: unknown[]) => count(...a) } } }));
vi.mock("resend", () => ({ Resend: class {} }));
vi.mock("@/lib/mailer", () => ({ buildBroadcastMailPayload: () => ({}) }));

import { GET } from "@/app/api/super-admin/broadcasts/route";

const countFor = async (filter: string) => {
  const req = { nextUrl: new URL(`http://x/api?count=1&filter=${filter}`) };
  await GET(req as never);
  return count.mock.calls.at(-1)![0].where;
};

describe("Mass Email audience", () => {
  beforeEach(() => { count.mockReset(); count.mockResolvedValue(0); });

  it("PAID = Standard + Premium, still skipping opted-out and unverified", async () => {
    expect(await countFor("PAID")).toEqual({
      platformEmailOptOut: false, emailVerified: { not: null }, isActive: true,
      plan: { tier: { in: ["STANDARD", "PREMIUM"] } },
    });
  });

  it("single tiers are unchanged", async () => {
    expect((await countFor("FREE")).plan).toEqual({ tier: "FREE" });
    expect((await countFor("PREMIUM")).plan).toEqual({ tier: "PREMIUM" });
  });
});
