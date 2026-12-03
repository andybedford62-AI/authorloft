// Founding Members page (/founding-members). Opt-in only: a founder appears
// when they are a Founding Member AND have turned on "Marketing Showcase" in
// Settings. A quote appears only when it is an approved testimonial that the
// founder submitted with consent (matched on their account email).

import { prisma } from "@/lib/db";

/** Below this many listed founders the page stays noindex and out of the sitemap. */
export const FOUNDERS_INDEX_MIN = 3;

const FOUNDER_WHERE = {
  isFoundingMember: true,
  showInShowcase:   true,
  isActive:         true,
} as const;

export function countListedFounders(): Promise<number> {
  return prisma.author.count({ where: FOUNDER_WHERE }).catch(() => 0);
}

export interface ListedFounder {
  id:              string;
  slug:            string;
  name:            string;
  tagline:         string | null;
  imageUrl:        string | null;
  isCover:         boolean;
  siteUrl:         string;
  since:           Date | null;
  quote:           string | null;
}

export async function getListedFounders(platformDomain: string): Promise<ListedFounder[]> {
  const authors = await prisma.author.findMany({
    where: FOUNDER_WHERE,
    select: {
      id: true, slug: true, email: true, displayName: true, name: true, tagline: true,
      profileImageUrl: true, customDomain: true, showcaseStyle: true, foundingMemberSince: true,
      books: {
        where:   { isPublished: true, coverImageUrl: { not: null } },
        orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
        take:    1,
        select:  { coverImageUrl: true },
      },
    },
    orderBy: [{ foundingMemberSince: "asc" }, { createdAt: "asc" }],
  }).catch(() => []);
  if (authors.length === 0) return [];

  const emails = authors.map((a) => a.email.toLowerCase());
  const quotes = await prisma.testimonial.findMany({
    where:   { isActive: true, consentToPublish: true, submitterEmail: { in: emails, mode: "insensitive" } },
    select:  { submitterEmail: true, quote: true },
    orderBy: { createdAt: "desc" },
  }).catch(() => []);
  const quoteByEmail = new Map<string, string>();
  for (const q of quotes) {
    const key = q.submitterEmail?.toLowerCase();
    if (key && !quoteByEmail.has(key)) quoteByEmail.set(key, q.quote);
  }

  return authors.map((a) => {
    const cover = a.books[0]?.coverImageUrl ?? null;
    const style = a.showcaseStyle ?? "photo";
    const imageUrl =
      style === "text" ? null
      : style === "book" ? (cover ?? a.profileImageUrl)
      : (a.profileImageUrl ?? cover);
    return {
      id:       a.id,
      slug:     a.slug,
      name:     a.displayName || a.name,
      tagline:  a.tagline,
      imageUrl,
      isCover:  !!imageUrl && imageUrl === cover && imageUrl !== a.profileImageUrl,
      siteUrl:  a.customDomain ? `https://${a.customDomain}` : `https://${a.slug}.${platformDomain}`,
      since:    a.foundingMemberSince,
      quote:    quoteByEmail.get(a.email.toLowerCase()) ?? null,
    };
  });
}
