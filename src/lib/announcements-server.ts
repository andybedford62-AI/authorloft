import { prisma } from "@/lib/db";
import { DEFAULT_DURATION_DAYS, pickAnnouncement, type BannerAnnouncement } from "@/lib/announcements";

/** The banner for this author right now, or null. Never throws: a banner must not break the admin. */
export async function getAnnouncementForAuthor(authorId: string, tier: string): Promise<BannerAnnouncement | null> {
  try {
    const now = new Date();
    const candidates = await prisma.announcement.findMany({
      where: {
        isActive: true,
        startsAt: { lte: now },
        // Rough cut in SQL; the exact 30-day default end is applied in pickAnnouncement.
        OR: [{ endsAt: { gt: now } }, { endsAt: null, startsAt: { gt: new Date(now.getTime() - DEFAULT_DURATION_DAYS * 86_400_000) } }],
        tiers: { has: tier as "FREE" | "STANDARD" | "PREMIUM" },
        dismissals: { none: { authorId } },
      },
      select: { id: true, title: true, body: true, ctaLabel: true, ctaUrl: true, tiers: true, isActive: true, startsAt: true, endsAt: true },
      orderBy: { startsAt: "desc" },
      take: 10,
    });
    const picked = pickAnnouncement(candidates, tier, [], now);
    if (!picked) return null;
    const { id, title, body, ctaLabel, ctaUrl } = picked;
    return { id, title, body, ctaLabel, ctaUrl };
  } catch (err) {
    console.error("[announcements] banner lookup failed:", err);
    return null;
  }
}
