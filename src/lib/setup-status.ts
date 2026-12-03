// "Set up" for an author: the five essentials. One rule for the dashboard's
// "Finish setting up" card, the Getting Started page and the admin menu (which
// hides Getting Started once all five are done). Pure, safe on the client.
// Plan: docs/ONBOARDING_SIMPLIFICATION_PLAN.md (item 4) and section G of
// docs/ADMIN_MENU_SIMPLIFICATION_PLAN.md.

import type { ContentType } from "@/lib/admin-content-types";

export interface SetupInput {
  emailVerified:   Date | string | null | undefined;
  bio:             string | null | undefined;
  shortBio:        string | null | undefined;
  profileImageUrl: string | null | undefined;
  logoUrl:         string | null | undefined;
  contactEmail:    string | null | undefined;
  /** Books + courses + music lists, drafts included. */
  contentCount:    number;
}

export type SetupEssentialKey = "email" | "content" | "bio" | "photo" | "contact";

export interface SetupEssential {
  key:   SetupEssentialKey;
  label: string;
  hint:  string;
  href:  string | null;
  done:  boolean;
}

const has = (s: string | null | undefined) => !!s?.trim();

const FIRST_CONTENT: Record<ContentType, { label: string; hint: string; href: string }> = {
  books:   { label: "Add your first book",               hint: "A title is enough to start",                 href: "/admin/books/new"   },
  courses: { label: "Add your first course",             hint: "A title and one module is enough to start",  href: "/admin/courses/new" },
  music:   { label: "Add your first music list / album", hint: "A title is enough to start",                 href: "/admin/music/new"   },
};

/**
 * The five essentials, in the order the author should do them. `contentTypes`
 * is the author's menu types (resolveAdminContentTypes); the first one picks
 * which "Add your first …" link to show.
 */
export function setupEssentials(input: SetupInput, contentTypes: readonly ContentType[] = ["books"]): SetupEssential[] {
  const first = FIRST_CONTENT[contentTypes[0] ?? "books"];
  return [
    { key: "email",   label: "Verify your email address", hint: "Check your inbox for the verification link", href: null, done: !!input.emailVerified },
    { key: "content", ...first, done: input.contentCount > 0 },
    { key: "bio",     label: "Write a short bio",          hint: "Tell visitors who you are and what you make", href: "/admin/branding", done: has(input.bio) || has(input.shortBio) },
    { key: "photo",   label: "Add a profile photo or logo", hint: "Shown on your homepage and About page",     href: "/admin/branding", done: has(input.profileImageUrl) || has(input.logoUrl) },
    { key: "contact", label: "Add a contact email",         hint: "So visitors can reach you from your Contact page", href: "/admin/branding", done: has(input.contactEmail) },
  ];
}

/** True when all five essentials are done. */
export function isAuthorSetUp(input: SetupInput): boolean {
  return setupEssentials(input).every((e) => e.done);
}
