import { describe, it, expect } from "vitest";
import { isAuthorSetUp, setupEssentials, type SetupInput } from "@/lib/setup-status";
import { buildAdminNav } from "@/lib/admin-nav-groups";

const full: SetupInput = {
  emailVerified:   new Date(),
  bio:             "I write thrillers.",
  shortBio:        null,
  profileImageUrl: "https://example.com/me.jpg",
  logoUrl:         null,
  contactEmail:    "me@example.com",
  contentCount:    1,
};

describe("isAuthorSetUp", () => {
  it("all five essentials = set up", () => {
    expect(isAuthorSetUp(full)).toBe(true);
  });

  it.each<[string, Partial<SetupInput>]>([
    ["email not verified", { emailVerified: null }],
    ["no content",         { contentCount: 0 }],
    ["no bio",             { bio: null }],
    ["no photo or logo",   { profileImageUrl: null }],
    ["no contact email",   { contactEmail: null }],
  ])("%s = not set up", (_name, over) => {
    expect(isAuthorSetUp({ ...full, ...over })).toBe(false);
  });

  it("whitespace-only bio or contact email doesn't count", () => {
    expect(isAuthorSetUp({ ...full, bio: "   " })).toBe(false);
    expect(isAuthorSetUp({ ...full, contactEmail: " " })).toBe(false);
  });

  it("short bio or logo is enough", () => {
    expect(isAuthorSetUp({ ...full, bio: null, shortBio: "Thrillers." })).toBe(true);
    expect(isAuthorSetUp({ ...full, profileImageUrl: null, logoUrl: "https://example.com/logo.png" })).toBe(true);
  });

  it("any content type counts (drafts included)", () => {
    // contentCount is books + courses + music; a music-only author with one list is set up.
    expect(isAuthorSetUp({ ...full, contentCount: 1 })).toBe(true);
  });
});

describe("setupEssentials", () => {
  it("content first after email, and the link follows the first menu type", () => {
    const e = setupEssentials({ ...full, contentCount: 0 }, ["music"]);
    expect(e.map((x) => x.key)).toEqual(["email", "content", "bio", "photo", "contact"]);
    expect(e[1]).toMatchObject({ href: "/admin/music/new", done: false });
  });
});

describe("buildAdminNav hideGettingStarted", () => {
  const base = { contentTypes: ["books"] as const, planTier: "FREE", featureGates: {}, isSuperAdmin: false };
  const gs = (hide: boolean) =>
    buildAdminNav({ ...base, contentTypes: [...base.contentTypes], hideGettingStarted: hide })
      .pinned.find((i) => i.href === "/admin/getting-started");

  it("set up: Getting Started leaves the menu but is still built (search lists it)", () => {
    expect(gs(true)).toMatchObject({ inMenu: false });
  });

  it("not set up: Getting Started is in the menu", () => {
    expect(gs(false)).toMatchObject({ inMenu: true });
  });
});
