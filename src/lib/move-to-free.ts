// What changes for THIS author when their plan moves to Free — shown on the
// "What changes" page (/admin/plan-change) and listed in the trial reminder and
// "ended" emails. Built from the same rules the downgrade code applies
// (plan-downgrade.ts limits + grace period, the theme reset in
// cron/expire-trials, and Feature Gates), so the notice matches what happens.

import { prisma } from "./db";
import { fetchPublished, GRACE_DAYS, KINDS, KIND_LABELS, PLAN_SELECT, limitsFromPlan, type ContentKind } from "./plan-downgrade";
import { getTheme, isThemeAllowed } from "./themes";
import { getAuthorQualifiesForMusicPalette } from "./author-queries";
import { canAccessFeature } from "./feature-gates";
import { NAV_GROUPS } from "./admin-nav-groups";

/** The theme cron/expire-trials switches to when Free doesn't include the current one. */
export const FREE_FALLBACK_THEME = "modern-minimal";

export type MoveToFreePreview = {
  /** Published content beyond the Free limits (unpublished after the grace period, never deleted). */
  over: { kind: ContentKind; count: number; limit: number }[];
  /** Custom domain that Free doesn't include (paused after the grace period). */
  customDomain: string | null;
  /** Theme change applied on the day of the move. */
  theme: { from: string; to: string } | null;
  /** Admin features the author's current plan has and Free doesn't (Feature Gates). */
  lostFeatures: string[];
  /** Music lists with more tracks than Free allows per list. */
  musicListsOverTrackCap: { count: number; cap: number } | null;
};

export function isEmptyPreview(p: MoveToFreePreview): boolean {
  return !p.over.length && !p.customDomain && !p.theme && !p.lostFeatures.length && !p.musicListsOverTrackCap;
}

/** Admin features open on `fromTier` but not on FREE, as menu labels. */
export function featuresLostOnFree(fromTier: string, gates: Record<string, string>): string[] {
  const items = NAV_GROUPS.flatMap((g) => g.items);
  return items
    .filter((i) => canAccessFeature(i.href, fromTier, gates) && !canAccessFeature(i.href, "FREE", gates))
    .map((i) => i.label);
}

export async function previewMoveToFree(authorId: string): Promise<MoveToFreePreview | null> {
  const [author, free, gatesRow] = await Promise.all([
    prisma.author.findUnique({
      where: { id: authorId },
      select: { siteTheme: true, customDomain: true, plan: { select: { tier: true } } },
    }),
    prisma.plan.findFirst({ where: { tier: "FREE" }, select: { ...PLAN_SELECT, maxTracksPerList: true } }),
    prisma.planFeatureConfig.findUnique({ where: { id: "singleton" } }),
  ]);
  if (!author || !free) return null;

  const limits = limitsFromPlan(free);
  const published = await fetchPublished(authorId);
  const over = KINDS.flatMap((kind) => {
    const limit = limits[kind];
    const count = published[kind].length;
    return limit !== null && limit >= 0 && count > limit ? [{ kind, count, limit }] : [];
  });

  let theme: MoveToFreePreview["theme"] = null;
  if (author.siteTheme) {
    const hasMusicContent = await getAuthorQualifiesForMusicPalette(authorId, author.siteTheme, "FREE");
    if (!isThemeAllowed(author.siteTheme, "FREE", { hasMusicContent })) {
      theme = { from: getTheme(author.siteTheme).name, to: getTheme(FREE_FALLBACK_THEME).name };
    }
  }

  let musicListsOverTrackCap: MoveToFreePreview["musicListsOverTrackCap"] = null;
  const cap = free.maxTracksPerList;
  if (cap !== null && cap !== undefined && free.musicEnabled) {
    const lists = await prisma.course.findMany({
      where: { authorId, kind: "MUSIC" },
      select: { modules: { select: { _count: { select: { lessons: true } } } } },
    });
    const count = lists.filter((l) => l.modules.reduce((n, m) => n + m._count.lessons, 0) > cap).length;
    if (count > 0) musicListsOverTrackCap = { count, cap };
  }

  const gates = (gatesRow?.gates as Record<string, string>) ?? {};
  const fromTier = author.plan?.tier ?? "FREE";

  return {
    over,
    customDomain: author.customDomain && !free.customDomain ? author.customDomain : null,
    theme,
    lostFeatures: fromTier === "FREE" ? [] : featuresLostOnFree(fromTier, gates),
    musicListsOverTrackCap,
  };
}

/**
 * Plain sentences for the page and emails. `graceEndsAt` is when over-limit
 * content would be unpublished (the move date + GRACE_DAYS).
 */
export function describeMoveToFree(p: MoveToFreePreview, graceEndsAt: string): string[] {
  const lines: string[] = [];
  if (p.theme) lines.push(`Your site theme changes from ${p.theme.from} to ${p.theme.to}. Free includes the 3 base themes.`);
  for (const o of p.over) {
    const l = KIND_LABELS[o.kind];
    const extra = o.count - o.limit;
    lines.push(
      `You have ${o.count} published ${o.count === 1 ? l.singular : l.plural}; Free includes ${o.limit}. ` +
      `${extra} ${extra === 1 ? l.singular : l.plural} will be unpublished on ${graceEndsAt} — not deleted — unless you upgrade or unpublish some yourself first.`,
    );
  }
  if (p.customDomain) {
    lines.push(`Your custom domain ${p.customDomain} isn't included in Free. On ${graceEndsAt} it pauses, and visitors are sent to your AuthorLoft address instead.`);
  }
  if (p.musicListsOverTrackCap) {
    const { count, cap } = p.musicListsOverTrackCap;
    lines.push(`${count} of your music lists ${count === 1 ? "has" : "have"} more than ${cap} tracks, the Free limit per list. The tracks stay, but saving changes to ${count === 1 ? "that list" : "those lists"} keeps only the first ${cap}.`);
  }
  if (p.lostFeatures.length) {
    lines.push(`These tools are part of Standard and will be locked: ${p.lostFeatures.join(", ")}. What you made with them stays in your account.`);
  }
  return lines;
}

export { GRACE_DAYS };
