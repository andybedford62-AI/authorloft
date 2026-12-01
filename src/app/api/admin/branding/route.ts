import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminAuthorIdForApi } from "@/lib/admin-auth";

/** Returns true if the URL is safe to store: must be https and match an allowed domain. Empty string always passes. */
function isSafeUrl(url: string | undefined, allowedDomains: string[]): boolean {
  if (!url) return true;
  try {
    const { protocol, hostname } = new URL(url);
    if (protocol !== "https:") return false;
    return allowedDomains.some(d => hostname === d || hostname.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

const URL_RULES: { field: string; label: string; domains: string[] }[] = [
  { field: "linkedinUrl",  label: "LinkedIn",  domains: ["linkedin.com"] },
  { field: "youtubeUrl",   label: "YouTube",   domains: ["youtube.com", "youtu.be"] },
  { field: "facebookUrl",  label: "Facebook",  domains: ["facebook.com", "fb.com"] },
  { field: "twitterUrl",   label: "X / Twitter", domains: ["twitter.com", "x.com"] },
  { field: "instagramUrl", label: "Instagram", domains: ["instagram.com"] },
  { field: "tiktokUrl",    label: "TikTok",    domains: ["tiktok.com"] },
  { field: "supportUrl",  label: "Support Link", domains: ["patreon.com", "ko-fi.com", "buymeacoffee.com", "gofundme.com", "paypal.com", "paypal.me"] },
];

export async function PATCH(req: NextRequest) {
  const authorId = await getAdminAuthorIdForApi();
  if (!authorId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();

  const {
    displayName, tagline, shortBio, bio,
    profileImageUrl, socialShareImageUrl, logoUrl, heroImageUrl, heroLayout,
    linkedinUrl, youtubeUrl, facebookUrl, twitterUrl, instagramUrl, tiktokUrl, supportUrl,
    contactEmail, contactResponseTime, contactOpenTo,
    heroTitle, heroSubtitle, showHeroBanner, heroFeaturedBookId, heroFocus,
    aboutStats, credentials, pressOutlets,
  } = body;

  // Validate social URLs before writing to DB
  for (const { field, label, domains } of URL_RULES) {
    if (!isSafeUrl(body[field], domains)) {
      return NextResponse.json(
        { error: `${label} URL must be a valid https:// link to ${domains[0]}.` },
        { status: 400 }
      );
    }
  }

  // Hero layout gate — author-left and author-right require a paid plan
  if (heroLayout && heroLayout !== "portrait") {
    const author = await prisma.author.findUnique({
      where:  { id: authorId },
      select: { heroLayout: true, plan: { select: { tier: true } } },
    });
    const tier = author?.plan?.tier ?? "FREE";
    // Only block an actual change. The DB default is "author-right" and the
    // main Save form re-sends the current value, so FREE authors who never
    // touched the layout would otherwise get a 403 on every bio/profile save.
    if (tier === "FREE" && heroLayout !== author?.heroLayout) {
      return NextResponse.json(
        { error: "Author Left and Author Right hero layouts require a Standard or Premium plan." },
        { status: 403 }
      );
    }
  }

  const author = await prisma.author.update({
    where: { id: authorId },
    data: {
      ...(displayName !== undefined && { displayName: displayName ?? null }),
      ...(tagline     !== undefined && { tagline:     tagline     ?? null }),
      ...(shortBio    !== undefined && { shortBio:    shortBio    ?? null }),
      ...(bio         !== undefined && { bio:         bio         ?? null }),
      ...(profileImageUrl !== undefined && {
        profileImageUrl: profileImageUrl || null,
      }),
      ...(socialShareImageUrl !== undefined && {
        socialShareImageUrl: socialShareImageUrl || null,
      }),
      ...(logoUrl !== undefined && {
        logoUrl: logoUrl || null,
      }),
      ...(heroImageUrl !== undefined && {
        heroImageUrl: heroImageUrl || null,
      }),
      ...(heroLayout && { heroLayout }),
      ...(linkedinUrl  !== undefined && { linkedinUrl:  linkedinUrl  || null }),
      ...(youtubeUrl   !== undefined && { youtubeUrl:   youtubeUrl   || null }),
      ...(facebookUrl  !== undefined && { facebookUrl:  facebookUrl  || null }),
      ...(twitterUrl   !== undefined && { twitterUrl:   twitterUrl   || null }),
      ...(instagramUrl !== undefined && { instagramUrl: instagramUrl || null }),
      ...(tiktokUrl    !== undefined && { tiktokUrl:    tiktokUrl    || null }),
      ...(supportUrl   !== undefined && { supportUrl:   supportUrl   || null }),
      ...(contactEmail        !== undefined && { contactEmail:        contactEmail        || null }),
      ...(contactResponseTime !== undefined && { contactResponseTime: contactResponseTime || null }),
      ...(contactOpenTo       !== undefined && { contactOpenTo:       contactOpenTo       || null }),
      ...(heroTitle    !== undefined && { heroTitle:    heroTitle    || null }),
      ...(heroSubtitle !== undefined && { heroSubtitle: heroSubtitle || null }),
      ...(typeof showHeroBanner === "boolean" && { showHeroBanner }),
      ...(heroFeaturedBookId !== undefined && {
        heroFeaturedBookId: heroFeaturedBookId || null,
      }),
      // A stale/invalid value self-heals at render time (resolveHeroFocus
      // only honors it if that type is still published), so no enum
      // validation is needed here.
      ...(heroFocus !== undefined && {
        heroFocus: ["BOOKS", "COURSES", "MUSIC"].includes(heroFocus) ? heroFocus : null,
      }),
      ...(Array.isArray(aboutStats) && { aboutStats }),
      ...(Array.isArray(credentials) && { credentials: credentials.slice(0, 3) }),
      ...(Array.isArray(pressOutlets) && { pressOutlets: pressOutlets.slice(0, 6) }),
    },
    select: { id: true, displayName: true, profileImageUrl: true },
  });

  return NextResponse.json(author);
}
