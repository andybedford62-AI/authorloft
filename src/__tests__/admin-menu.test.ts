import { describe, it, expect, vi, beforeEach } from "vitest";

// ── mocks for the content-types route ─────────────────────────────────────────
const authorId = vi.fn();
const counts   = vi.fn();
const update   = vi.fn();
vi.mock("@/lib/admin-auth", () => ({ getAdminAuthorIdForApi: () => authorId() }));
vi.mock("@/lib/admin-content-types-server", () => ({ getAdminContentCounts: () => counts() }));
vi.mock("@/lib/db", () => ({
  prisma: { author: { update: (...a: unknown[]) => update(...a), findUnique: vi.fn() } },
}));

import {
  addTypesLabel, resolveAdminContentTypes, signupContentTypes, type ContentCounts,
} from "@/lib/admin-content-types";
import {
  ADMIN_BOTTOM_ITEMS, ADMIN_PINNED_ITEMS, NAV_GROUPS, buildAdminNav, isPlatformPath,
} from "@/lib/admin-nav-groups";
import { PATCH } from "@/app/api/admin/content-types/route";

const none: ContentCounts = { books: 0, courses: 0, music: 0 };

describe("resolveAdminContentTypes", () => {
  it("uses the signup type until the author saves a choice", () => {
    expect(resolveAdminContentTypes({ creatorType: "music", chosen: [], counts: none })).toEqual(["music"]);
    expect(resolveAdminContentTypes({ creatorType: "book",  chosen: [], counts: none })).toEqual(["books"]);
    expect(signupContentTypes("both")).toEqual(["books", "courses"]);
    expect(signupContentTypes(undefined)).toEqual(["books"]);
  });

  it("a saved choice replaces the signup type", () => {
    expect(resolveAdminContentTypes({ creatorType: "book", chosen: ["music"], counts: none })).toEqual(["music"]);
  });

  it("any type with content is always shown, drafts included", () => {
    expect(resolveAdminContentTypes({ creatorType: "book", chosen: ["books"], counts: { ...none, music: 2 } }))
      .toEqual(["books", "music"]);
  });

  it("ignores unknown saved values", () => {
    expect(resolveAdminContentTypes({ creatorType: "course", chosen: ["podcasts"], counts: none })).toEqual(["courses"]);
  });
});

describe("buildAdminNav", () => {
  const nav = (over: Partial<Parameters<typeof buildAdminNav>[0]> = {}) => buildAdminNav({
    contentTypes: ["books", "courses", "music"], planTier: "PREMIUM", featureGates: {}, isSuperAdmin: false, ...over,
  });
  const menuHrefs = (n: ReturnType<typeof buildAdminNav>) =>
    [...n.pinned, ...n.groups.flatMap((g) => g.items), ...n.bottom].filter((i) => i.inMenu).map((i) => i.href);

  it("a music-only author gets no book items and an add link for the others", () => {
    const n = nav({ contentTypes: ["music"] });
    const hrefs = menuHrefs(n);
    expect(hrefs).toContain("/admin/music");
    for (const h of ["/admin/books", "/admin/series", "/admin/book-promo", "/admin/media-kit", "/admin/courses"]) {
      expect(hrefs).not.toContain(h);
    }
    expect(n.missingTypes).toEqual(["books", "courses"]);
    expect(addTypesLabel(n.missingTypes)).toBe("Books or Courses");
  });

  it("hidden items are still built (search lists them), just not in the menu", () => {
    const books = nav({ contentTypes: ["music"] }).groups.flatMap((g) => g.items).find((i) => i.href === "/admin/books");
    expect(books?.inMenu).toBe(false);
  });

  it("all three types = everything in the menu and no add link", () => {
    const n = nav();
    expect(n.missingTypes).toEqual([]);
    expect(menuHrefs(n)).toHaveLength(ADMIN_PINNED_ITEMS.length + NAV_GROUPS.flatMap((g) => g.items).length + ADMIN_BOTTOM_ITEMS.length);
  });

  it("locked items come after open ones in each group, order otherwise kept", () => {
    const n = nav({ planTier: "FREE" });
    for (const g of n.groups) {
      const firstLocked = g.items.findIndex((i) => i.locked);
      if (firstLocked >= 0) expect(g.items.slice(firstLocked).every((i) => i.locked)).toBe(true);
    }
    const content = n.groups.find((g) => g.key === "content")!.items.map((i) => i.href);
    expect(content.indexOf("/admin/books")).toBeLessThan(content.indexOf("/admin/series"));
    expect(content.indexOf("/admin/flip-books")).toBeGreaterThan(content.indexOf("/admin/music")); // Premium-only, locked on Free
  });

  it("DISABLED items are removed; super admins are never locked", () => {
    const n = nav({ planTier: "FREE", featureGates: { "/admin/promote": "DISABLED" }, isSuperAdmin: true });
    expect(menuHrefs(n)).not.toContain("/admin/promote");
    expect(n.groups.flatMap((g) => g.items).some((i) => i.locked)).toBe(false);
  });

  it("every admin page is in the menu once", () => {
    const hrefs = menuHrefs(nav());
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs).toContain("/admin/arcs");
  });
});

describe("super admin mode", () => {
  it("platform pages switch the sidebar to the Platform menu", () => {
    expect(isPlatformPath("/super-admin")).toBe(true);
    expect(isPlatformPath("/super-admin/authors/abc")).toBe(true);
    expect(isPlatformPath("/admin/genres")).toBe(true);
    expect(isPlatformPath("/admin/course-categories")).toBe(true);
    expect(isPlatformPath("/admin/dashboard")).toBe(false);
    expect(isPlatformPath("/admin/genres-x")).toBe(false);
  });
});

describe("PATCH /api/admin/content-types", () => {
  const call = (body: unknown) =>
    PATCH(new Request("http://x", { method: "PATCH", body: JSON.stringify(body) }) as never);

  beforeEach(() => {
    [authorId, counts, update].forEach((m) => m.mockReset());
    authorId.mockResolvedValue("a1");
    counts.mockResolvedValue(none);
    update.mockResolvedValue({});
  });

  it("401 when signed out", async () => {
    authorId.mockResolvedValue(null);
    expect((await call({ types: ["books"] })).status).toBe(401);
  });

  it("rejects an empty list and unknown types", async () => {
    expect((await call({ types: [] })).status).toBe(400);
    expect((await call({ types: ["podcasts"] })).status).toBe(400);
    expect(update).not.toHaveBeenCalled();
  });

  it("re-adds a type that has content", async () => {
    counts.mockResolvedValue({ ...none, music: 3 });
    const res = await call({ types: ["books"] });
    expect((await res.json()).types).toEqual(["books", "music"]);
    expect(update).toHaveBeenCalledWith({ where: { id: "a1" }, data: { adminContentTypes: ["books", "music"] } });
  });
});

// ── Super admin menu (E) ──────────────────────────────────────────────────────
import { readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { SUPER_ADMIN_GROUPS, SUPER_ADMIN_PINNED_ITEMS } from "@/lib/admin-nav-groups";
import { SOCIAL_PROMOTE_TABS, activeSocialPromoteTab } from "@/lib/social-promote-tabs";

vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error(`REDIRECT ${url}`); } }));
import SocialPromotePage from "@/app/(super-admin)/super-admin/social-promote/page";

describe("super admin menu", () => {
  const hrefs = [...SUPER_ADMIN_PINNED_ITEMS, ...SUPER_ADMIN_GROUPS.flatMap((g) => g.items)].map((i) => i.href);

  it("every super admin page is in the menu exactly once", () => {
    const dir = join(process.cwd(), "src/app/(super-admin)/super-admin");
    const pages = readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(join(dir, d.name, "page.tsx")))
      .map((d) => `/super-admin/${d.name}`);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const p of pages) expect(hrefs).toContain(p);
  });

  it("Social Promote is one link, not five", () => {
    expect(hrefs).toContain("/super-admin/social-promote");
    expect(hrefs.filter((h) => h.startsWith("/super-admin/social-promote/"))).toEqual([]);
  });

  it("/super-admin/social-promote opens the first tab", () => {
    expect(() => SocialPromotePage()).toThrow("REDIRECT /super-admin/social-promote/platforms");
  });

  it("the tab for the current path is active", () => {
    expect(activeSocialPromoteTab("/super-admin/social-promote/log")).toBe(SOCIAL_PROMOTE_TABS[3].href);
    expect(activeSocialPromoteTab("/super-admin/social-promote/promo-types/x")).toBe(SOCIAL_PROMOTE_TABS[1].href);
    expect(activeSocialPromoteTab("/super-admin/social-promote/logs")).toBeNull();
    expect(activeSocialPromoteTab("/super-admin/authors")).toBeNull();
  });
});
