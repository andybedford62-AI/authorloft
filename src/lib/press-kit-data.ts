// Merges a book, its author and the saved press kit entries into the flyer's
// fields, and lists what is missing or too long. Pure: no database access.

import { parseFormatPrices, directSaleCardFormat, type BookFormatId } from "@/lib/book-formats";
import { getAuthorBaseUrl } from "@/lib/site-url";
import { formatCents } from "@/lib/utils";
import { paletteKey } from "@/lib/press-kit-palettes";
import { LIMITS, DEFAULT_PROMO_HEADING, wordCount, overLimit, type PressKitLimit } from "@/lib/press-kit-limits";

export { wordCount };

export type Highlight = { heading: string; line: string };

export type PressKitOverrides = {
  heading?: string | null;
  palette?: string | null;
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
  isbn: string | null; asin: string | null; priceCents: number; availableFormats: string[];
  series: { name: string } | null;
  directSaleItems: {
    format: string; printBinding: string | null; priceCents: number;
    isActive: boolean; isReaderMagnet: boolean;
  }[];
  reviews: { quote: string; reviewerName: string; source: string | null }[];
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
    // Special hyphens and spaces the flyer fonts lack would print as boxes.
    .replace(/[\u2010\u2011\u2012]/g, "-")
    .replace(/[\u00a0\u2000-\u200a\u202f]/g, " ")
    .replace(/[\u00ad\u200b-\u200d\ufeff]/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** As many whole sentences as fit; the text unchanged if even the first one doesn't. */
export function fitSentences(text: string, maxWords: number, maxChars: number): string {
  const fits = (s: string) => wordCount(s) <= maxWords && s.length <= maxChars;
  if (fits(text)) return text;
  let out = "";
  for (const [p, paragraph] of text.split(/\n+/).filter(Boolean).entries()) {
    // Not after an initial: "(A.P.) Bedford" and "U.S. Air Force" stay whole.
    const sentences = paragraph.split(/(?<=[.!?]["”’)]?)(?<!\b[A-Z]\.["”’)]?)\s+(?=["“(]?[A-Z0-9])/);
    for (const [i, sentence] of sentences.entries()) {
      const next = out ? `${out}${p > 0 && i === 0 ? "\n\n" : " "}${sentence.trim()}` : sentence.trim();
      if (!fits(next)) return out || text;
      out = next;
    }
  }
  return out || text;
}

/** A short opening line on the book page ("Lost in the abyss…") serves as the tagline. */
function splitHook(text: string): { hook: string | null; rest: string } {
  const [first, ...others] = text.split(/\n\n+/);
  return others.length && wordCount(first) <= 12 && first.length <= 90
    ? { hook: first, rest: others.join("\n\n") }
    : { hook: null, rest: text };
}

/** A real ISBN-10 or ISBN-13, judged by its check digit. */
function isIsbn(value: string): boolean {
  const s = value.replace(/[\s-]/g, "").toUpperCase();
  const sum = (weight: (i: number) => number) =>
    [...s].reduce((total, c, i) => total + (c === "X" ? 10 : Number(c)) * weight(i), 0);
  if (/^97[89]\d{10}$/.test(s)) return sum((i) => (i % 2 ? 3 : 1)) % 10 === 0;
  return /^\d{9}[\dX]$/.test(s) && sum((i) => 10 - i) % 11 === 0;
}

/** The book page's ISBN: its ISBN box, or an ISBN typed into the Amazon ID box. */
export function bookPageIsbn(book: { isbn: string | null; asin: string | null }): string | null {
  return book.isbn?.trim() || (book.asin && isIsbn(book.asin) ? book.asin.trim() : null);
}

/** The short description; the long one instead when that is too brief to fill the flyer. */
function bookCopy(book: PressKitBook) {
  const copy = (html: string | null) => {
    const { hook, rest } = splitHook(plainText(html));
    return { hook, rest, synopsis: fitSentences(rest, LIMITS.synopsis.maxWords, LIMITS.synopsis.maxChars) };
  };
  const short = copy(book.shortDescription);
  const long = copy(book.description);
  const useLong = wordCount(short.synopsis) < LIMITS.synopsis.min
    && wordCount(long.synopsis) > wordCount(short.synopsis)
    && !overLimit(long.synopsis, LIMITS.synopsis);
  const chosen = useLong || !short.rest ? long : short;
  return { ...chosen, hook: short.hook ?? chosen.hook, fromLong: useLong };
}

/** The list price per format; else what the book is sold for here. */
function formatPrice(book: PressKitBook, format: BookFormatId): number | undefined {
  const list = parseFormatPrices(book.formatPrices);
  if (list[format]) return list[format];
  const direct = book.directSaleItems
    .filter((i) => i.isActive && !i.isReaderMagnet && i.priceCents > 0
      && directSaleCardFormat(i.format, i.printBinding) === format)
    .map((i) => i.priceCents);
  if (direct.length) return Math.min(...direct);
  // Older books have a single price and one format.
  const only = book.availableFormats.length === 1 && book.availableFormats[0] === format;
  return only && !Object.keys(list).length && book.priceCents > 0 ? book.priceCents : undefined;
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

function isNumericFacebook(url: string | null): boolean {
  try {
    const u = new URL(url ?? "");
    return /(^|\.)facebook\.com$/.test(u.hostname) && u.pathname === "/profile.php" && !!u.searchParams.get("id");
  } catch {
    return false;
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

  // Saved entries are used as typed. Text taken from the book or profile is
  // trimmed to whole sentences, and the form says so.
  const { hook, rest, synopsis: fromBook, fromLong } = bookCopy(book);
  const synopsis = saved?.synopsis || fromBook;
  const profileBio = plainText(author.pressBio) || plainText(author.shortBio) || plainText(author.bio);
  const bio = saved?.bio || fitSentences(profileBio, LIMITS.bio.maxWords, LIMITS.bio.maxChars);
  const synopsisShortened = !saved?.synopsis && synopsis !== rest;
  const bioShortened = !saved?.bio && bio !== profileBio;

  const price = (format: BookFormatId) => {
    const cents = formatPrice(book, format);
    return cents ? formatCents(cents) : null;
  };
  const review = book.reviews.find((r) => r.quote.trim() && r.quote.trim().length <= 300);
  const noIsbns = !saved?.isbnPaperback && !saved?.isbnHardcover && !saved?.isbnEbook;
  // 979-8 numbers are the ones Amazon issues for print, so with one print format
  // there is no doubt which it belongs to.
  const pageIsbn = noIsbns ? bookPageIsbn(book) : null;
  const printFormats = book.availableFormats.filter((f) => f === "PAPERBACK" || f === "HARDBACK");
  const isbnFormat = pageIsbn?.replace(/[\s-]/g, "").startsWith("9798") && printFormats.length === 1
    ? printFormats[0] : null;

  const socials = ([
    ["Facebook",  author.facebookUrl],
    ["Instagram", author.instagramUrl],
    ["TikTok",    author.tiktokUrl],
    ["YouTube",   author.youtubeUrl],
    ["X",         author.twitterUrl],
  ] as const).flatMap(([network, url]) => {
    // A number-only Facebook profile has no handle, so the author's name stands in.
    const handle = socialHandle(url) ??
      (network === "Facebook" && isNumericFacebook(url) ? author.displayName || author.name : null);
    return handle ? [{ network, handle }] : [];
  });

  const fields = {
    heading:     saved?.heading || DEFAULT_PROMO_HEADING,
    palette:     paletteKey(saved?.palette),
    title:       book.title,
    subtitle:    book.subtitle,
    authorName:  author.displayName || author.name,
    coverUrl:    book.coverImageUrl,
    photoUrl:    author.profileImageUrl,
    tagline:     saved?.tagline || hook,
    synopsis,
    highlights:  parseHighlights(saved?.highlights),
    bio,
    prices: {
      ebook:     price("EBOOK"),
      paperback: price("PAPERBACK"),
      hardcover: price("HARDBACK"),
    },
    retailers:   retailerNames(book.retailerLinks),
    qrUrl:       saved?.qrUrl || `${siteUrl}/books/${book.slug}`,
    qrLabel:     saved?.qrLabel || DEFAULT_QR_LABEL,
    publicationDate: book.releaseDate ?? book.publishedAt,
    genres:      book.genres.slice(0, 2).map((g) => g.genre.name),
    pageCount:   book.pageCount,
    series:      book.series?.name ?? null,
    review:      review
      ? { quote: review.quote.trim(), by: [review.reviewerName, review.source].filter(Boolean).join(", ") }
      : null,
    /** The book page's ISBN, shown only while no per-format ISBN is entered. */
    isbn:        isbnFormat ? null : pageIsbn,
    isbns: {
      paperback: saved?.isbnPaperback ?? (isbnFormat === "PAPERBACK" ? pageIsbn : null),
      hardcover: saved?.isbnHardcover ?? (isbnFormat === "HARDBACK" ? pageIsbn : null),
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
  else if (wordCount(fields.tagline) > LIMITS.tagline.maxWords) add("Tagline", `${wordCount(fields.tagline)} words; maximum is ${LIMITS.tagline.maxWords}.`);

  const synopsisWords = wordCount(synopsis);
  if (!synopsisWords) add("Synopsis", "Missing.");
  else if (synopsisWords < LIMITS.synopsis.min) add("Synopsis", `${synopsisWords} words; 80–90 fills the flyer best.`);
  else if (synopsisWords > LIMITS.synopsis.maxWords) add("Synopsis", `${synopsisWords} words; maximum is ${LIMITS.synopsis.maxWords}.`);
  else if (!saved?.synopsis && fromLong) add("Synopsis", "Taken from your long description, because the short one is brief.");
  else if (synopsisShortened) add("Synopsis", "Shortened to whole sentences from your book page. Edit it below if needed.");

  if (fields.highlights.length < 3) add("Highlights", `${fields.highlights.length} entered; 3–5 works best.`);
  fields.highlights.forEach((h, i) => {
    const n = wordCount(h.heading);
    if (n < LIMITS.heading.min || n > LIMITS.heading.maxWords) add(`Highlight ${i + 1}`, "Heading should be 2–5 words.");
    if (!h.line) add(`Highlight ${i + 1}`, "Add the supporting line.");
    else if (wordCount(h.line) > LIMITS.line.maxWords) add(`Highlight ${i + 1}`, "Line is over 16 words.");
  });

  const bioWords = wordCount(bio);
  if (!bioWords) add("Bio", "Missing.");
  else if (bioShortened) add("Bio", "Shortened to whole sentences from your profile. Edit it below if needed.");
  else if (bioWords < 45 || bioWords > 55) add("Bio", `${bioWords} words; aim for 45–55.`);

  if (!Object.values(fields.prices).some(Boolean)) add("Prices", "No format prices set.", bookHref);
  if (!fields.retailers.length) add("Retailers", "No active retailer links.", bookHref);
  if (!fields.publicationDate) add("Publication date", "Missing.", bookHref);
  if (!fields.genres.length) add("Genre", "Missing.", bookHref);
  if (!fields.pageCount) add("Page count", "Missing.", bookHref);
  if (!fields.isbn && !Object.values(fields.isbns).some(Boolean)) add("ISBNs", "None on the book page.", bookHref);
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
  const limit = (label: string, value: string | null, max: PressKitLimit) => {
    if (value && overLimit(value, max)) {
      out.push(`Shorten the ${label} to ${max.maxWords} words (${max.maxChars} characters) or fewer.`);
    }
  };
  limit("promo heading", f.heading, LIMITS.promoHeading);
  limit("title", f.title, { min: 0, maxWords: 12, maxChars: 70 });
  limit("subtitle", f.subtitle, { min: 0, maxWords: 22, maxChars: 120 });
  limit("tagline", f.tagline, LIMITS.tagline);
  limit("synopsis", f.synopsis, LIMITS.synopsis);
  limit("bio", f.bio, LIMITS.bio);
  f.highlights.forEach((h, i) => {
    limit(`highlight ${i + 1} heading`, h.heading, LIMITS.heading);
    limit(`highlight ${i + 1} line`, h.line, LIMITS.line);
  });
  limit("QR label", f.qrLabel, LIMITS.qrLabel);
  return out;
}
