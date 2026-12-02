// "What's new" announcements: Super Admin writes one, authors on the chosen
// plans see it as a banner at the top of the admin until they dismiss it.
// Pure rules here; DB access is in announcements-server.ts.
import { z } from "zod";

export const ANNOUNCEMENT_TIERS = ["FREE", "STANDARD", "PREMIUM"] as const;
export type AnnouncementTier = (typeof ANNOUNCEMENT_TIERS)[number];

/** With no end date, an announcement stops showing this many days after it starts. */
export const DEFAULT_DURATION_DAYS = 30;

export const LIMITS = { title: 80, body: 240, ctaLabel: 30, ctaUrl: 500 } as const;

/** What the author banner needs. */
export type BannerAnnouncement = {
  id:       string;
  title:    string;
  body:     string;
  ctaLabel: string | null;
  ctaUrl:   string | null;
};

export type AnnouncementTiming = {
  isActive: boolean;
  startsAt: Date;
  endsAt:   Date | null;
};

export function effectiveEnd(a: Pick<AnnouncementTiming, "startsAt" | "endsAt">): Date {
  return a.endsAt ?? new Date(a.startsAt.getTime() + DEFAULT_DURATION_DAYS * 86_400_000);
}

export type AnnouncementStatus = "off" | "scheduled" | "live" | "ended";

export function announcementStatus(a: AnnouncementTiming, now = new Date()): AnnouncementStatus {
  if (!a.isActive) return "off";
  if (a.startsAt > now) return "scheduled";
  if (effectiveEnd(a) <= now) return "ended";
  return "live";
}

/**
 * The one banner an author should see: live, for their plan, not dismissed.
 * Newest start date wins.
 */
export function pickAnnouncement<T extends AnnouncementTiming & { id: string; tiers: string[] }>(
  list: T[],
  tier: string,
  dismissedIds: Iterable<string>,
  now = new Date(),
): T | null {
  const dismissed = new Set(dismissedIds);
  return list
    .filter((a) => announcementStatus(a, now) === "live" && a.tiers.includes(tier) && !dismissed.has(a.id))
    .sort((x, y) => y.startsAt.getTime() - x.startsAt.getTime())[0] ?? null;
}

/** Button link: an /admin/... path, or a full https:// URL. */
export function isAllowedCtaUrl(url: string): boolean {
  if (url.startsWith("/admin/") || url === "/admin") return !url.startsWith("//") && !/[\s\\]/.test(url);
  try {
    const u = new URL(url);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
}

const optionalText = (max: number) =>
  z.string().trim().max(max, `Keep this under ${max} characters`).nullish().transform((v) => v || null);

const date = z.coerce.date({ error: "Enter a valid date" });

export const announcementSchema = z
  .object({
    title:    z.string().trim().min(1, "Title is required").max(LIMITS.title, `Keep the title under ${LIMITS.title} characters`),
    body:     z.string().trim().min(1, "Message is required").max(LIMITS.body, `Keep the message under ${LIMITS.body} characters`),
    ctaLabel: optionalText(LIMITS.ctaLabel),
    ctaUrl:   optionalText(LIMITS.ctaUrl).refine((v) => v === null || isAllowedCtaUrl(v), "Link must start with /admin/ or https://"),
    tiers:    z.array(z.enum(ANNOUNCEMENT_TIERS)).min(1, "Choose at least one plan")
                .transform((t) => ANNOUNCEMENT_TIERS.filter((x) => t.includes(x))),
    startsAt: date,
    endsAt:   date.nullish().transform((v) => v ?? null),
    isActive: z.boolean().default(true),
  })
  .refine((a) => !a.ctaLabel === !a.ctaUrl, { message: "Button text and link go together: fill in both or neither", path: ["ctaUrl"] })
  .refine((a) => a.endsAt === null || a.endsAt > a.startsAt, { message: "End date must be after the start date", path: ["endsAt"] });

export type AnnouncementInput = z.infer<typeof announcementSchema>;
