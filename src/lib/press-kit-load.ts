import { prisma } from "@/lib/db";
import { buildPressKit } from "@/lib/press-kit-data";

/** One book's press kit: raw records plus the merged flyer fields. Null if not this author's published book. */
export async function loadPressKit(authorId: string, bookId: string) {
  const [author, book] = await Promise.all([
    prisma.author.findUnique({
      where:  { id: authorId },
      select: {
        name: true, displayName: true, slug: true, customDomain: true, customDomainStatus: true,
        profileImageUrl: true, pressBio: true, shortBio: true, bio: true,
        pressContact: true, contactEmail: true,
        facebookUrl: true, instagramUrl: true, youtubeUrl: true, twitterUrl: true, tiktokUrl: true,
        customAccentColor: true,
        plan: { select: { tier: true } },
      },
    }),
    prisma.book.findFirst({
      where:  { id: bookId, authorId, isPublished: true },
      select: {
        title: true, slug: true, subtitle: true, shortDescription: true, description: true,
        coverImageUrl: true, releaseDate: true, publishedAt: true, pageCount: true,
        formatPrices: true, isbn: true, asin: true, priceCents: true, availableFormats: true,
        series:        { select: { name: true } },
        directSaleItems: {
          select: { format: true, printBinding: true, priceCents: true, isActive: true, isReaderMagnet: true },
        },
        reviews: {
          select: { quote: true, reviewerName: true, source: true },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        },
        genres:        { select: { genre: { select: { name: true } } } },
        retailerLinks: { select: { label: true, isActive: true }, orderBy: { sortOrder: "asc" } },
        pressKit: true,
      },
    }),
  ]);
  if (!author || !book) return null;
  return { author, book, ...buildPressKit(book, author, book.pressKit) };
}
