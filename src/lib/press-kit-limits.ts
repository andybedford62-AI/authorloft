// Word and character limits for the flyer, shared by the form, the save check
// and the export check. No imports, so the browser can use it.

export type PressKitLimit = {
  /** Fewer words than this gets a hint; 0 = no minimum. */
  min: number;
  maxWords: number;
  maxChars: number;
};

/** Printed at the top of the promo unless the author types their own. */
export const DEFAULT_PROMO_HEADING = "Book Promo";

export const LIMITS = {
  promoHeading: { min: 0, maxWords: 4, maxChars: 20 },
  tagline:  { min: 0,  maxWords: 14,  maxChars: 90 },
  synopsis: { min: 80, maxWords: 100, maxChars: 620 },
  bio:      { min: 45, maxWords: 60,  maxChars: 380 },
  heading:  { min: 2,  maxWords: 6,   maxChars: 40 },
  line:     { min: 0,  maxWords: 16,  maxChars: 100 },
  qrLabel:  { min: 0,  maxWords: 7,   maxChars: 40 },
} satisfies Record<string, PressKitLimit>;

export function wordCount(s: string): number {
  return s.split(/\s+/).filter(Boolean).length;
}

export function overLimit(text: string, limit: PressKitLimit): boolean {
  const t = text.trim();
  return wordCount(t) > limit.maxWords || t.length > limit.maxChars;
}
