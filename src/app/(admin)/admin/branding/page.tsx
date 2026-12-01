import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { BrandingForm } from "@/components/admin/branding-form";
import { getAdminAuthorId } from "@/lib/admin-auth";
import { getAuthorContentPresence } from "@/lib/author-queries";
import { getAuthorBaseUrl } from "@/lib/site-url";

export default async function BrandingPage() {
  const authorId = await getAdminAuthorId();

  const [author, books, presence] = await Promise.all([
    prisma.author.findUnique({
      where: { id: authorId },
      select: {
        displayName: true, tagline: true, shortBio: true, bio: true,
        slug: true, customDomain: true,
        profileImageUrl: true,
        socialShareImageUrl: true,
        logoUrl: true,
        heroImageUrl: true,
        heroLayout: true,
        heroFeaturedBookId: true,
        heroFocus: true,
        linkedinUrl: true, youtubeUrl: true, facebookUrl: true,
        twitterUrl: true, instagramUrl: true, tiktokUrl: true, supportUrl: true,
        contactEmail: true, contactResponseTime: true, contactOpenTo: true,
        heroTitle: true, heroSubtitle: true,
        showHeroBanner: true,
        aboutStats: true,
        credentials: true,
        pressOutlets: true,
        plan: { select: { tier: true } },
      },
    }),
    prisma.book.findMany({
      where: { authorId, isPublished: true },
      select: { id: true, title: true, coverImageUrl: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
    getAuthorContentPresence(authorId),
  ]);

  if (!author) redirect("/login");

  const initial = {
    displayName:    author.displayName    ?? "",
    tagline:        author.tagline        ?? "",
    shortBio:       author.shortBio       ?? "",
    bio:            author.bio            ?? "",
    profileImageUrl: author.profileImageUrl ?? "",
    socialShareImageUrl: author.socialShareImageUrl ?? "",
    logoUrl:         author.logoUrl         ?? "",
    heroImageUrl:    author.heroImageUrl    ?? "",
    heroLayout:      author.heroLayout      ?? "author-right",
    linkedinUrl:    author.linkedinUrl    ?? "",
    youtubeUrl:     author.youtubeUrl     ?? "",
    facebookUrl:    author.facebookUrl    ?? "",
    twitterUrl:     author.twitterUrl     ?? "",
    instagramUrl:   author.instagramUrl   ?? "",
    tiktokUrl:      author.tiktokUrl      ?? "",
    supportUrl:     author.supportUrl     ?? "",
    contactEmail:        author.contactEmail        ?? "",
    contactResponseTime: author.contactResponseTime ?? "",
    contactOpenTo:       author.contactOpenTo       ?? "",
    heroTitle:           author.heroTitle           ?? "",
    heroSubtitle:        author.heroSubtitle        ?? "",
    showHeroBanner:      author.showHeroBanner      ?? true,
    heroFeaturedBookId:  author.heroFeaturedBookId  ?? "",
    heroFocus:           author.heroFocus           ?? "",
    aboutStats: Array.isArray(author.aboutStats)
      ? (author.aboutStats as { value: string; label: string }[])
      : [],
    credentials: Array.isArray(author.credentials)
      ? (author.credentials as string[]).slice(0, 3)
      : ["", "", ""],
    pressOutlets: Array.isArray(author.pressOutlets) ? author.pressOutlets : [],
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Profile &amp; Branding</h1>
        <p className="text-sm text-gray-500 mt-1">
          Update your photo, bio, and how your author site looks and feels.
        </p>
      </div>
      <BrandingForm siteUrl={getAuthorBaseUrl(author)} initial={initial} books={books} planTier={author.plan?.tier ?? "FREE"} presence={presence} />
    </div>
  );
}
