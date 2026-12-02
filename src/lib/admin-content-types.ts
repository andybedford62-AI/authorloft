// Which content types (books, courses, music) an author's admin menu shows.
// Pure rules, safe to import on the client. The DB lookup lives in
// admin-content-types-server.ts. Plan: docs/ADMIN_MENU_SIMPLIFICATION_PLAN.md.

import { z } from "zod";

export const CONTENT_TYPES = ["books", "courses", "music"] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  books:   "Books",
  courses: "Courses",
  music:   "Music",
};

/** Content counts per type (drafts included). */
export type ContentCounts = Record<ContentType, number>;

/** Author.creatorType (onboarding path) → content types. Legacy "both" = books + courses. */
export function signupContentTypes(creatorType: string | null | undefined): ContentType[] {
  switch (creatorType) {
    case "course": return ["courses"];
    case "music":  return ["music"];
    case "both":   return ["books", "courses"];
    default:       return ["books"];
  }
}

/**
 * The types the admin menu shows. The author's saved choice
 * (Author.adminContentTypes) replaces the signup type once they have saved
 * one; any type that has content is always shown, so nothing the author made
 * drops out of the menu.
 */
export function resolveAdminContentTypes(input: {
  creatorType: string | null | undefined;
  chosen:      readonly string[];
  counts:      ContentCounts;
}): ContentType[] {
  const chosen = input.chosen.filter((t): t is ContentType => (CONTENT_TYPES as readonly string[]).includes(t));
  const base   = new Set<ContentType>(chosen.length > 0 ? chosen : signupContentTypes(input.creatorType));
  return CONTENT_TYPES.filter((t) => base.has(t) || input.counts[t] > 0);
}

/** "Courses or Music" — for the "+ Add …" link under the Content group. */
export function addTypesLabel(missing: readonly ContentType[]): string {
  const labels = missing.map((t) => CONTENT_TYPE_LABELS[t]);
  if (labels.length <= 1) return labels.join("");
  return `${labels.slice(0, -1).join(", ")} or ${labels[labels.length - 1]}`;
}

export const contentTypesSchema = z.object({
  types: z.array(z.enum(CONTENT_TYPES)).min(1, "Choose at least one."),
});
