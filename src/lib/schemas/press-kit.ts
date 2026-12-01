import { z } from "zod";
import { cleanIdentifier } from "@/lib/book-identifiers";
import { PALETTE_KEYS } from "@/lib/press-kit-palettes";
import { LIMITS, overLimit, type PressKitLimit } from "@/lib/press-kit-limits";

/** Optional text: trimmed, "" → null. Max lengths are storage limits, not the flyer's word limits. */
const text = (max: number) =>
  z.string().trim().max(max, `Keep this under ${max} characters`).nullish().transform((v) => v || null);

const isbn = z.string().max(40).nullish()
  .transform((v) => cleanIdentifier(v))
  .refine((v) => v === null || /^(97[89])?\d{9}[\dX]$/i.test(v.replace(/[\s-]/g, "")), "Enter a 10 or 13 digit ISBN");

const httpsUrl = text(500).refine((v) => {
  if (v === null) return true;
  try {
    const u = new URL(v);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
}, "Enter a full https:// link");

export const pressKitSchema = z.object({
  heading:       text(60),
  palette:       z.enum(PALETTE_KEYS).nullish().transform((v) => v ?? null),
  tagline:       text(200),
  synopsis:      text(1500),
  highlights:    z.array(z.object({
                   heading: z.string().trim().max(80),
                   line:    z.string().trim().max(200),
                 })).max(5).default([])
                  .transform((rows) => rows.filter((r) => r.heading || r.line)),
  bio:           text(800),
  isbnPaperback: isbn,
  isbnHardcover: isbn,
  isbnEbook:     isbn,
  qrUrl:         httpsUrl,
  qrLabel:       text(60),
}).superRefine((v, ctx) => {
  const check = (label: string, value: string | null, max: PressKitLimit, path: (string | number)[]) => {
    if (value && overLimit(value, max)) {
      ctx.addIssue({
        code: "custom", path,
        message: `${label} is too long: ${max.maxWords} words (${max.maxChars} characters) at most.`,
      });
    }
  };
  check("Promo heading", v.heading, LIMITS.promoHeading, ["heading"]);
  check("Tagline", v.tagline, LIMITS.tagline, ["tagline"]);
  check("Synopsis", v.synopsis, LIMITS.synopsis, ["synopsis"]);
  check("Bio", v.bio, LIMITS.bio, ["bio"]);
  check("QR label", v.qrLabel, LIMITS.qrLabel, ["qrLabel"]);
  v.highlights.forEach((h, i) => {
    check(`Highlight ${i + 1} heading`, h.heading, LIMITS.heading, ["highlights", i, "heading"]);
    check(`Highlight ${i + 1} line`, h.line, LIMITS.line, ["highlights", i, "line"]);
  });
});

export type PressKitInput = z.infer<typeof pressKitSchema>;
