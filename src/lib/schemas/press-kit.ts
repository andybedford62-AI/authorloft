import { z } from "zod";
import { cleanIdentifier } from "@/lib/book-identifiers";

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
  scene:         text(300),
  mood:          text(100),
});

export type PressKitInput = z.infer<typeof pressKitSchema>;
