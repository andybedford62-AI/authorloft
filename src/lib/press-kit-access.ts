// Access rules for Book Promo (the per-book Press Kit). Server-only.
// 1. Preview list: PRESS_KIT_PREVIEW_AUTHORS (comma-separated slugs).
// 2. Plan tier: its own Feature Gates key, set in Super Admin.
import { tierLabel } from "@/lib/feature-gates";

export const BOOK_PROMO_GATE = "/admin/press-kit";

export function isPressKitPreview(slug: string | null | undefined): boolean {
  if (!slug) return false;
  return (process.env.PRESS_KIT_PREVIEW_AUTHORS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .includes(slug.toLowerCase());
}

/** Message shown when the author's plan is below the Book Promo gate. */
export function bookPromoLockedMessage(required: string): string {
  return required === "DISABLED"
    ? "Book Promo is not available right now."
    : `Book Promo requires a ${tierLabel(required)} plan or higher.`;
}
