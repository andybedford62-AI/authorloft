import { describe, it, expect, afterEach } from "vitest";
import { exportBlockers, buildPressKit, fitSentences, bookPageIsbn, socialHandle, plainText, type PressKitAuthor, type PressKitBook } from "@/lib/press-kit-data";
import { isPressKitPreview } from "@/lib/press-kit-access";
import { pressKitSchema } from "@/lib/schemas/press-kit";

const book: PressKitBook = {
  title: "Night Dive", slug: "night-dive", subtitle: "Alone in the Dark",
  shortDescription: null, description: "<p>When Sarah's light fails.</p>",
  coverImageUrl: null, releaseDate: null, publishedAt: new Date("2026-01-01"),
  pageCount: null, formatPrices: { EBOOK: 699, HARDBACK: 2499 },
  isbn: null, asin: null, priceCents: 0, availableFormats: [], series: null, directSaleItems: [], reviews: [],
  genres: [], retailerLinks: [{ label: "Amazon", isActive: true }, { label: "Old", isActive: false }],
};

const author: PressKitAuthor = {
  name: "Anthony Bedford", displayName: null, slug: "apbedford",
  customDomain: "example.com", customDomainStatus: "PENDING", profileImageUrl: null,
  pressBio: "", shortBio: "Diver.", bio: null, pressContact: null, contactEmail: "a@example.com",
  facebookUrl: null, instagramUrl: null, youtubeUrl: null,
  twitterUrl: "https://x.com/AndyBedford0406", tiktokUrl: null,
};

describe("buildPressKit", () => {
  it("falls back to profile data and omits blanks", () => {
    const { fields, issues } = buildPressKit(book, author, null);
    expect(fields.synopsis).toBe("When Sarah's light fails.");
    expect(fields.bio).toBe("Diver.");
    expect(fields.prices).toEqual({ ebook: expect.stringContaining("6.99"), paperback: null, hardcover: expect.stringContaining("24.99") });
    expect(fields.retailers).toEqual(["Amazon"]);
    expect(fields.socials).toEqual([{ network: "X", handle: "AndyBedford0406" }]);
    expect(fields.website).not.toContain("example.com"); // unverified domain
    expect(fields.qrUrl).toMatch(/\/books\/night-dive$/);
    expect(issues.map((i) => i.field)).toContain("Cover");
  });

  it("prefers saved entries and uses a verified domain", () => {
    const { fields } = buildPressKit(book, { ...author, customDomainStatus: "VERIFIED" }, {
      tagline: "Lost in the abyss.", synopsis: "Mine", highlights: [{ heading: "A B", line: "C" }, { bad: 1 }],
      bio: null, isbnPaperback: null, isbnHardcover: null, isbnEbook: null,
      qrUrl: null, qrLabel: null, scene: null, mood: null,
    });
    expect(fields.synopsis).toBe("Mine");
    expect(fields.highlights).toHaveLength(1);
    expect(fields.website).toBe("example.com");
  });
});

describe("helpers", () => {
  it("reads handles and skips id-only links", () => {
    expect(socialHandle("https://youtube.com/@abc")).toBe("@abc");
    expect(socialHandle("https://youtube.com/channel/UC1")).toBe("UC1");
    expect(socialHandle("https://facebook.com/profile.php?id=1")).toBeNull();
  });

  it("strips HTML without double-decoding", () => {
    expect(plainText("<p>A &amp;lt; B</p>")).toBe("A &lt; B");
  });
});

describe("isPressKitPreview", () => {
  const before = process.env.PRESS_KIT_PREVIEW_AUTHORS;
  afterEach(() => {
    if (before === undefined) delete process.env.PRESS_KIT_PREVIEW_AUTHORS;
    else process.env.PRESS_KIT_PREVIEW_AUTHORS = before;
  });

  it("is off when unset and matches listed slugs only", () => {
    delete process.env.PRESS_KIT_PREVIEW_AUTHORS;
    expect(isPressKitPreview("apbedford")).toBe(false);
    process.env.PRESS_KIT_PREVIEW_AUTHORS = " APBedford , other";
    expect(isPressKitPreview("apbedford")).toBe(true);
    expect(isPressKitPreview("apb")).toBe(false);
  });
});

describe("pressKitSchema", () => {
  it("cleans blanks and ISBN labels", () => {
    const r = pressKitSchema.parse({ tagline: "  ", isbnEbook: "ISBN: 978-1-2345-6789-7", highlights: [{ heading: "", line: "" }] });
    expect(r.tagline).toBeNull();
    expect(r.isbnEbook).toBe("978-1-2345-6789-7");
    expect(r.highlights).toEqual([]);
  });

  it("rejects non-https links and bad ISBNs", () => {
    expect(pressKitSchema.safeParse({ qrUrl: "http://a.com" }).success).toBe(false);
    expect(pressKitSchema.safeParse({ qrUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(pressKitSchema.safeParse({ isbnEbook: "123" }).success).toBe(false);
  });
});

describe("flyer export checks", () => {
  const base = {
    title: "Night Dive", subtitle: null, coverUrl: "https://x/c.webp", tagline: null, synopsis: "Short.",
    bio: "Short.", highlights: [], qrLabel: "Scan to explore the book",
  } as unknown as Parameters<typeof exportBlockers>[0];

  it("allows text within limits", () => {
    expect(exportBlockers(base)).toEqual([]);
  });

  it("refuses a missing cover and text that would be cut off", () => {
    const out = exportBlockers({ ...base, coverUrl: null, synopsis: "word ".repeat(120).trim() });
    expect(out).toHaveLength(2);
  });
});

describe("book page data", () => {
  it("uses the short opening line as the tagline and keeps it out of the synopsis", () => {
    const { fields } = buildPressKit(
      { ...book, shortDescription: "<p>Your next breath.</p><p>Sarah dives at night.</p>" }, author, null);
    expect(fields.tagline).toBe("Your next breath.");
    expect(fields.synopsis).toBe("Sarah dives at night.");
  });

  it("falls back to the sale price, and shows the book ISBN until one is assigned", () => {
    const sold = {
      ...book, formatPrices: null, isbn: "123",
      directSaleItems: [{ format: "PRINT", printBinding: null, priceCents: 999, isActive: true, isReaderMagnet: false }],
    };
    expect(buildPressKit(sold, author, null).fields.prices.paperback).toContain("9.99");
    expect(buildPressKit(sold, author, null).fields.isbn).toBe("123");
  });

  it("trims long profile text to whole sentences without splitting initials", () => {
    const text = "Anthony (A.P.) Bedford served in the U.S. Air Force. " + "He dives often. ".repeat(40);
    const out = fitSentences(text.trim(), 12, 200);
    expect(out).toBe("Anthony (A.P.) Bedford served in the U.S. Air Force. He dives often.");
  });
});

describe("automation", () => {
  it("takes the long description when the short one is brief", () => {
    const long = "She dives again tonight. ".repeat(15).trim();
    const { fields } = buildPressKit({ ...book, shortDescription: "<p>Brief.</p>", description: `<p>${long}</p>` }, author, null);
    expect(fields.synopsis).toBe(long);
  });

  it("reads a real ISBN from the Amazon ID box, but not an Amazon ID", () => {
    expect(bookPageIsbn({ isbn: null, asin: "979-8144107129" })).toBe("979-8144107129");
    expect(bookPageIsbn({ isbn: null, asin: "B0HFDH89VT" })).toBeNull();
    expect(bookPageIsbn({ isbn: null, asin: "979-8144107120" })).toBeNull();
    const { fields } = buildPressKit({ ...book, asin: "979-8144107129", availableFormats: ["PAPERBACK"] }, author, null);
    expect(fields.isbns.paperback).toBe("979-8144107129");
    expect(fields.isbn).toBeNull();
  });

  it("replaces characters the flyer fonts cannot draw", () => {
    expect(plainText("<p>four\u2011thousand\u2011ton\u202ftomb</p>")).toBe("four-thousand-ton tomb");
  });

  it("refuses to save text over the limit", () => {
    expect(pressKitSchema.safeParse({ synopsis: "word ".repeat(101) }).success).toBe(false);
  });
});

describe("promo heading", () => {
  it("defaults to Book Promo and can be changed", () => {
    expect(buildPressKit(book, author, null).fields.heading).toBe("Book Promo");
    expect(buildPressKit(book, author, { heading: "New Release" } as never).fields.heading).toBe("New Release");
  });

  it("is limited to 20 characters", () => {
    expect(pressKitSchema.safeParse({ heading: "New Release" }).success).toBe(true);
    expect(pressKitSchema.safeParse({ heading: "A heading that is far too long" }).success).toBe(false);
  });
});

describe("number-only Facebook profile", () => {
  it("shows the author's name beside the icon", () => {
    const { fields } = buildPressKit(book, { ...author, facebookUrl: "https://www.facebook.com/profile.php?id=123" }, null);
    expect(fields.socials.find((s) => s.network === "Facebook")?.handle).toBe(author.displayName || author.name);
  });
});

describe("palettes", () => {
  it("defaults to classic and ignores unknown names", () => {
    expect(buildPressKit(book, author, null).fields.palette).toBe("classic");
    expect(buildPressKit(book, author, { palette: "romance" } as never).fields.palette).toBe("romance");
    expect(buildPressKit(book, author, { palette: "nope" } as never).fields.palette).toBe("classic");
  });
  it("accepts only known palettes on save", () => {
    expect(pressKitSchema.safeParse({ palette: "scifi" }).success).toBe(true);
    expect(pressKitSchema.safeParse({ palette: "nope" }).success).toBe(false);
  });
});
