// Access rule for Book Promo (the per-book Press Kit): its own Feature Gates
// key, set in Super Admin → Feature Gates (default STANDARD).
import { tierLabel } from "@/lib/feature-gates";

export const BOOK_PROMO_GATE = "/admin/book-promo";

/** Message shown when the author's plan is below the Book Promo gate. */
export function bookPromoLockedMessage(required: string): string {
  return required === "DISABLED"
    ? "Book Promo is not available right now."
    : `Book Promo requires a ${tierLabel(required)} plan or higher.`;
}
