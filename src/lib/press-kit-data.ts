// Merges a book, its author and the saved press kit entries into the flyer's
// fields, and lists what is missing or too long. Pure: no database access.

import { parseFormatPrices } from "@/lib/book-formats";
import { getAuthorBaseUrl } from "@/lib/site-url";
import { formatCents } from "@/lib/utils";

export type Highlight = { heading: string; line: string };

export type PressKitOverrides = {
  tagline: string | null; synopsis: string | null; highlights: unknown; bio: string | null;
  isbnPaperback: string | null; isbnHardcover: string | null; isbnEbook: string | null;
  qrUrl: string | null; qrLabel: string | null; scene: string | null; mood: string | null;
};

export type PressKitBook = {
  title: string; slug: string; subtitle: string | null;
  shortDescription: string | null; description: string | null;
  coverImageUrl: string | null; releaseDate: Date | null; publishedAt: Date | null;
  pageCount: number | null; formatPrices: unknown;
  genres: { genre: { name: string } }[];
  retailerLinks: { label: string; isActive: boolean }[];
};

export type PressKitAuthor = {
  name: string; displayName: string | null; slug: string;
  customDomain: string | null; customDomainStatus: string | null;
  profileImageUrl: string | null;
  pressBio: string | null; shortBio: string | null; bio: string | null;
  pressContact: string | null; contactEmail: string | null;
  facebookUrl: string | null; instagramUrl: string | null; youtubeUrl: string | null;
  twitterUrl: string | null; tiktokUrl: string | null;
};

export type PressKitIssue = {
  field: string;
  message: string;
  /** Where the author fixes it; null = on the press kit form itself. */
  fixHref: string | null;
};

export const DEFAULT_QR_LABEL = "Scan to explore the book";

export function plainText(html: string | null | undefined): string {
  if (!html) return "";
  return html
    .replace(/<\/(p|div|h[1-6]|li)>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function wordCount(s: string): number {
  return s.split(/\s+/).filter(Boolean).length;
}

export function parseHighlights(input: unknown): Highlight[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((r): r is Highlight => !!r && typeof r.heading === "string" && typeof r.line === "string")
    .slice(0, 5);
}

/** Profile link → "@handle", or the page name for links without an @ handle. */
export function socialHandle(url: string | null): string | null {
  if (!url) return null;
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    if (parts.length === 0) return null;
    const first = ["channel", "c", "user", "pages"].includes(parts[0]) ? parts[1] : parts[0];
    // e.g. facebook.com/profile.php?id=… has no readable handle
    if (!first || first.endsWith(".php")) return null;
    return decodeURIComponent(first);
  } catch {
    return null;
  }
}

/** Store names for the flyer: button text like "Buy on Amazon" becomes "Amazon"; Goodreads isn't a store. */
function retailerNames(links: { label: string; isActive: boolean }[]): string[] {
  const names = links
    .filter((l) => l.isActive)
    .map((l) => l.label.replace(/^\s*(buy|view|get it|get|order|shop|find it)\s+(now\s+)?(on|at|from)\s+/i, "").trim())
    .filter((name) => name && !/^goodreads$/i.test(name));
  return [...new Set(names)];
}

export function buildPressKit(book: PressKitBook, author: PressKitAuthor, saved: PressKitOverrides | null) {
  const siteUrl = getAuthorBaseUrl({
    slug: author.slug,
    customDomain: author.customDomainStatus === "VERIFIED" ? author.customDomain : null,
  });

  const synopsis = saved?.synopsis || plainText(book.shortDescription) || plainText(book.description);
  const bio = saved?.bio
    || plainText(author.pressBio) || plainText(author.shortBio) || plainText(author.bio);

  const cents = parseFormatPrices(book.formatPrices);
  const price = (c: number | undefined) => (c ? formatCents(c) : null);

  const socials = ([
    ["Facebook",  author.facebookUrl],
    ["Instagram", author.instagramUrl],
    ["TikTok",    author.tiktokUrl],
    ["YouTube",   author.youtubeUrl],
    ["X",         author.twitterUrl],
  ] as const).flatMap(([network, url]) => {
    const handle = socialHandle(url);
    return handle ? [{ network, handle }] : [];
  });

  const fields = {
    title:       book.title,
    subtitle:    book.subtitle,
    authorName:  author.displayName || author.name,
    coverUrl:    book.coverImageUrl,
    photoUrl:    author.profileImageUrl,
    tagline:     saved?.tagline ?? null,
    synopsis,
    highlights:  parseHighlights(saved?.highlights),
    bio,
    prices: {
      ebook:     price(cents.EBOOK),
      paperback: price(cents.PAPERBACK),
      hardcover: price(cents.HARDBACK),
    },
    retailers:   retailerNames(book.retailerLinks),
    qrUrl:       saved?.qrUrl || `${siteUrl}/books/${book.slug}`,
    qrLabel:     saved?.qrLabel || DEFAULT_QR_LABEL,
    publicationDate: book.releaseDate ?? book.publishedAt,
    genres:      book.genres.slice(0, 2).map((g) => g.genre.name),
    pageCount:   book.pageCount,
    isbns: {
      paperback: saved?.isbnPaperback ?? null,
      hardcover: saved?.isbnHardcover ?? null,
      ebook:     saved?.isbnEbook ?? null,
    },
    website:     siteUrl.replace(/^https?:\/\//, ""),
    socials,
    mediaEmail:  author.pressContact || author.contactEmail,
    scene:       saved?.scene ?? null,
    mood:        saved?.mood ?? null,
  };

  const issues: PressKitIssue[] = [];
  const add = (field: string, message: string, fixHref: string | null = null) =>
    issues.push({ field, message, fixHref });
  const bookHref = "/admin/books";
  const brandHref = "/admin/branding";

  if (!fields.coverUrl) add("Cover", "Required: add a book cover.", bookHref);
  if (!fields.photoUrl) add("Author photo", "Missing: the photo circle will be hidden.", brandHref);
  if (!fields.tagline) add("Tagline", "Missing.");
  else if (wordCount(fields.tagline) > 12) add("Tagline", `${wordCount(fields.tagline)} words; limit is 12.`);

  const synopsisWords = wordCount(synopsis);
  if (!synopsisWords) add("Synopsis", "Missing.");
  else if (synopsisWords < 80 || synopsisWords > 90) add("Synopsis", `${synopsisWords} words; aim for 80–90.`);

  if (fields.highlights.length < 5) add("Highlights", `${fields.highlights.length} of 5 entered.`);
  fields.highlights.forEach((h, i) => {
    const n = wordCount(h.heading);
    if (n < 2 || n > 5) add(`Highlight ${i + 1}`, "Heading should be 2–5 words.");
    if (!h.line) add(`Highlight ${i + 1}`, "Add the supporting line.");
    else if (wordCount(h.line) > 14) add(`Highlight ${i + 1}`, "Line is over 14 words.");
  });

  const bioWords = wordCount(bio);
  if (!bioWords) add("Bio", "Missing.");
  else if (bioWords < 45 || bioWords > 55) add("Bio", `${bioWords} words; aim for 45–55.`);

  if (!Object.values(fields.prices).some(Boolean)) add("Prices", "No format prices set.", bookHref);
  if (!fields.retailers.length) add("Retailers", "No active retailer links.", bookHref);
  if (!fields.publicationDate) add("Publication date", "Missing.", bookHref);
  if (!fields.genres.length) add("Genre", "Missing.", bookHref);
  if (!fields.pageCount) add("Page count", "Missing.", bookHref);
  if (!Object.values(fields.isbns).some(Boolean)) add("ISBNs", "None entered.");
  if (!fields.qrUrl.startsWith("https://")) add("QR link", "Must start with https://.");
  if (!fields.mediaEmail) add("Media email", "Add a press or contact email.", "/admin/media-kit");
  if (!socials.length) add("Social links", "None set.", brandHref);

  return { fields, issues };
}

export type PressKitFields = ReturnType<typeof buildPressKit>["fields"];

/** Reasons the flyer can't be drawn. Longer text would be cut off, so it is refused instead. */
export function exportBlockers(f: PressKitFields): string[] {
  const out: string[] = [];
  if (!f.coverUrl) out.push("Add a book cover.");
  const limit = (label: string, value: string | null, words: number, chars: number) => {
    if (value && (wordCount(value) > words || value.length > chars)) {
      out.push(`Shorten the ${label} to ${words} words (${chars} characters) or fewer.`);
    }
  };
  limit("title", f.title, 12, 70);
  limit("subtitle", f.subtitle, 16, 90);
  limit("tagline", f.tagline, 14, 90);
  limit("synopsis", f.synopsis, 100, 620);
  limit("bio", f.bio, 60, 380);
  f.highlights.forEach((h, i) => {
    limit(`highlight ${i + 1} heading`, h.heading, 6, 40);
    limit(`highlight ${i + 1} line`, h.line, 16, 100);
  });
  limit("QR label", f.qrLabel, 7, 40);
  return out;
}
