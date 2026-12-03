# Admin menu simplification plan (Dec 2 2026)

Status: **A–D shipped to prod Dec 2 2026 (`31becab5`).** Scope agreed with Andy: A + B + C + D below.
E (super admin regroup) and F (page merges) are listed at the end as later work.

## Why

Findings from the Dec 2 2026 review of `src/lib/admin-nav-groups.ts` and `src/components/admin/sidebar.tsx`:

- An author sees 30 links (3 pinned + 27 in 6 groups). A super admin sees those plus 27 more in the same sidebar (about 57).
- Every author sees Books, Courses and Music items. Live data on Dec 2: 21 active accounts signed up for books (2 of them have courses or music), 4 for music.
- Free authors (19 of 25 active) see 10 of the 27 group items locked.
- Related tasks are split across groups (promotion is in 4 groups; Search Engines and SEO Audit are in different groups; Legal Pages and Reader Privacy are in different groups).
- Audience, Sales, Tools and Account start closed, so Settings and Messages are hidden on a first visit.

## A. Show only the content types an author creates

### Rule

A content type (books, courses, music) is shown in the admin menu when **any** of these is true:

1. It is the author's signup type (`Author.creatorType`; legacy `"both"` = books + courses) — only until the author saves a choice in Settings; the saved choice then replaces it.
2. The author has at least one item of that type, published or draft (`Book` for books; `Course` with `kind = COURSE` for courses; `Course` with `kind = MUSIC` for music — always filter on `kind`).
3. The author ticked it in **Settings → Account → What do you create?** (new field). The boxes are pre-ticked with the types currently shown.

Super admins see every type on their own account. While impersonating, they see the author's menu, so they see what the author sees.

Hidden items are **not blocked**: direct URLs keep working, and Cmd/Ctrl+K search still lists every page (hidden ones are marked "not in your menu"). Nothing an author made can disappear from reach.

### Which menu items follow which type

| Type | Menu items |
|---|---|
| Books | Books, Series, Bundles, Flip Books, Media Kit, Book Promo, ARCs |
| Courses | Courses |
| Music | Music |
| Always shown | everything else (Specials and Discount Codes apply to any content) |

A **"+ Add Courses or Music"** link (wording lists only the types not shown) sits at the end of the Content group and opens `/admin/settings?tab=account#content-types`. When all three types are shown, the link is not shown.

### Settings: "What do you create?"

- Three tick boxes: Books, Courses, Music, on the Account tab.
- A type that has content is ticked and cannot be unticked; the note says why (for example "You have 3 music lists").
- At least one type must stay ticked.
- Saving refreshes the menu (`router.refresh()`).
- Uses the admin button standard (Check = Save).

### Database (schema change — follow the migration workflow)

```sql
ALTER TABLE "Author" ADD COLUMN "adminContentTypes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
```

- Existing table, so no new GRANTs. No backfill: the rule unions this field with the signup type and existing content at read time, so nobody's menu loses anything on day one.
- Steps: edit `prisma/schema.prisma` → apply via Supabase MCP `apply_migration` → `prisma/migrations/<date>_author_admin_content_types/migration.sql` → `npm run check:all`.
- `creatorType` stays as it is (onboarding, dashboard emphasis, emails, Super Admin badge).

### Code

- New `src/lib/admin-content-types.ts`: `resolveAdminContentTypes({ creatorType, chosen, presence })` (pure) and `getAdminContentPresence(authorId)` (three `findFirst`/`count` queries with `take: 1`).
- `src/lib/admin-nav-groups.ts`: add `contentType?: "books" | "courses" | "music"` to `NavItem`.
- New pure builder `buildAdminNav({ types, planTier, gates, isSuperAdmin })` used by **both** the sidebar and the command palette, so they cannot drift.
- `src/app/(admin)/layout.tsx`: load presence + `adminContentTypes`, pass the resolved types to `AdminShell` → sidebar and command palette.
- New `PATCH /api/admin/content-types` (zod: subset of the three types, non-empty; the server re-adds any type that has content).

## B. "My site / Platform" switch for super admins

- A two-way control at the top of the sidebar, shown to super admins only.
- The mode follows the current page: `/super-admin/*` plus `/admin/genres` and `/admin/course-categories` = **Platform**; everything else = **My site**. No stored state.
- Clicking **Platform** goes to `/super-admin`; clicking **My site** goes to `/admin/dashboard`.
- Only one menu is shown at a time. The purple Super Admin styling stays for Platform mode.
- Cmd/Ctrl+K still searches both menus.

## C. Regrouped author menu

| Group | Items | Opens by default |
|---|---|---|
| Pinned | Dashboard, Getting Started, Analytics, Messages (unread badge) | — |
| Content | Books, Series, Bundles, Flip Books, ARCs, Courses, Music, + Add link | yes |
| Website | Pages, Blog, Appearance, Branding, Search Engines, Legal Pages, Reader Privacy (GDPR) | yes |
| Marketing | Newsletter, Promote, Book Promo, Media Kit, Specials, Discount Codes, Reader Feedback | yes |
| Sales | Orders (was "Sales"), Invoices & Tax | no |
| Bottom, always shown | AI Assistant, SEO Audit, Settings, Help & Support | — |

- ARCs gets a menu item (gate `/admin/arcs`, Standard); today it is reachable only from Books.
- Book Promo gets its own icon (no longer shares Newspaper with Blog).
- URLs do not change. Saved open/closed state uses new localStorage keys so the new defaults apply once.

Approximate link counts after A + C: book author ~28, book + courses + music (Andy) ~30, music-only ~21. The count drops most for single-type authors; for everyone, related tasks end up in one group.

### Text that names the old menu paths (update in the same change)

- Help Centre articles (DB): "How do I export all my data?" and "How do I delete my account?" (`Account → Privacy & GDPR` → `Website → Reader Privacy (GDPR)`); "How do I set a book price and accept discount codes?" (`Sales → Discount Codes` → `Marketing → Discount Codes`). Check "How do I connect Stripe…" (matched `account →`, likely Settings, verify).
- `docs/BOOK_PROMO_ANNOUNCEMENT_EMAILS.md`: `Audience → Book Promo` → `Marketing → Book Promo`. The Dec 2 email to Standard already went out with the old path; the banner button links by URL, so it still works.
- Re-grep `src/` and the DB for `→` paths before shipping.

## D. Locked items at the end of each group

- Within each group, items the author can open come first, then locked items (lock icon, upgrade tooltip unchanged).
- Same order in the command palette.

## Tests (pure functions, no DB)

- `resolveAdminContentTypes`: signup type only; content adds a type; ticked adds a type; legacy `"both"`; empty choice falls back to signup type.
- `buildAdminNav`: a music-only author has no Books items and gets the "+ Add Courses or Music" link; all three types = no add link; DISABLED gates hidden; locked items after unlocked; super admin (not impersonating) sees all types; sidebar and command palette get the same list.
- Super admin mode from path, including `/admin/genres`.
- `PATCH /api/admin/content-types`: rejects an empty list and unknown values; re-adds a type that has content.
- Confirm each guard test fails when its rule is removed.

## Verification on staging

- Andy's account (all three types): menu shows everything; Platform switch works.
- Impersonate a music-only author: no Books items; "+ Add" link → tick Books → Books items appear.
- Free author: locked items at the end of each group.
- Cmd/Ctrl+K finds a hidden page and marks it "not in your menu".

## Docs to update when shipped

`docs/CHANGELOG.md`, `docs/FEATURE_BACKLOG.md` (move to Shipped), Help Centre articles above, the work log. `/features` and `FEATURE_MATRIX.md` are not affected (no plan-tier change).

## E. Super admin menu regroup (shipped to prod Dec 2 2026, `f67f4eda`)

Since B, the super admin menu shows on its own (Platform mode), so this is about finding things inside it.

### Today (27 links: 1 pinned + 26 in 5 groups)

- **Authors:** All Authors, Access Requests, Support Tickets, Announcements
- **Billing & Plans:** Plans, Coupons, Feature Gates, Achievement Badges
- **Marketing (8):** Blog & News, News Subscribers, Guides, Resources, Resource Downloads, Content Categories, Social Media, FAQs — site content mixed with audience lists
- **Social Promote (5):** Platforms, Promo Types, Prompts & Test, Generation Log, Settings — five links to configure one feature
- **Platform:** Genres, Course Categories, Help Articles, Platform Legal, Platform Settings — Help Articles is site content

### Proposed (23 links: 1 pinned + 22 in 5 groups)

| Group | Items |
|---|---|
| Pinned | Platform Dashboard |
| Authors | All Authors, Access Requests, Support Tickets, Announcements *(unchanged)* |
| Plans & Billing | Plans, Coupons, Feature Gates, Achievement Badges *(renamed from Billing & Plans)* |
| Site Content | Blog & News, Guides, Help Articles, FAQs, Resources, Content Categories |
| Audience & Social | News Subscribers, Resource Downloads, Social Media, **Social Promote** (one link) |
| Platform | Genres, Course Categories, Platform Legal, Platform Settings |

- All groups open by default (the Platform menu now stands alone and fits); open/closed choices still remembered, under new `admin-nav-v2-sa-*` keys so the new defaults apply once.
- Help Articles moves from Platform to Site Content (it is public help content, next to FAQs and Guides).
- No URLs change. Cmd/Ctrl+K picks up the new list automatically.

### Social Promote as one page with tabs

- New `src/app/(super-admin)/super-admin/social-promote/layout.tsx`: heading "Social Promote" and a tab bar of links — **Platforms · Promo Types · Prompts & Test · Generation Log · Settings** — to the existing five routes. The active tab follows the URL, so the links already in use keep working: the abuse-check email (`/social-promote/log`) and the Prompts panel's links into Promo Types.
- New `social-promote/page.tsx`: redirects `/super-admin/social-promote` (404 today) to `/platforms`.
- Each page's `Social Promote — X` heading becomes a smaller `X` subheading under the shared one.
- The menu item `/super-admin/social-promote` is active on every tab (existing `startsWith(href + "/")` rule).

### Tests

- Every super admin page is in the menu exactly once (list of hrefs), and the Social Promote subpages are not separate menu items.
- `/super-admin/social-promote` redirects to `/platforms`.
- Tab bar: the tab for the current path is marked active (pure helper, e.g. `activeSocialPromoteTab(pathname)`).

### Verify on staging

- Platform menu shows 5 groups, all open; Social Promote is one link and all five tabs work.
- The Generation Log link in the abuse-check email still opens the Log tab.

### Docs when shipped

`docs/CHANGELOG.md`, `docs/FEATURE_BACKLOG.md` (move E to Shipped), work log. No Help Centre or `/features` changes (super admin only).

## G. Hide Getting Started once the author is set up (built Dec 3 2026 with onboarding item 4; on staging)

### What exists today

- `/admin/getting-started` lists 13 items in 8 sections. Five sections are marked optional on the page (custom domain, media kit, search engines, accent colour, Stripe for direct sales).
- The dashboard has its own, separate checklist (`checklistSteps` in `admin/dashboard/page.tsx`): 3 required steps, 3 optional, with a dismissible "Next steps" card (`Author.hideNextStepsChecklist`).
- Both pick the content step from `Author.creatorType`, not from the menu's content types (A).

### Why "complete" can't mean every item

Live data, Dec 2 2026 (25 active authors): 1 has connected Stripe, and custom domain needs Standard+. If the rule were "all 13 items done", the link would almost never leave the menu.

### Rule: "set up" = the essentials

All of these are true:

1. Email verified
2. Bio written (bio or short bio)
3. Profile photo or logo
4. Contact email
5. At least one book, course or music list (drafts count)

Live data: 12 of 25 active authors meet all five today. (Without the contact email: 13.) Stripe, custom domain, media kit, search engines and accent colour stay on the page as optional.

The rule is worked out on each page load, so if something becomes undone (for example the author deletes their only book), the link comes back.

### Where the page goes when hidden

- Leaves the pinned items (Dashboard, Analytics, Messages stay).
- Still opens by URL and in Cmd/Ctrl+K ("Not in your menu").
- The dashboard's "Next steps" card already links to it.
- On the page itself, when set up: a short line at the top — "You're set up. This page has left your menu; find it again with search (Ctrl+K)."

### Code

- New pure `src/lib/setup-status.ts`: `isAuthorSetUp({ emailVerified, bio, shortBio, profileImageUrl, logoUrl, contactEmail, contentCount })`, with the five essentials as a named list so the page and the menu use the same rule.
- `admin/getting-started/page.tsx`: mark the five essentials and show the "You're set up" line; the rest unchanged.
- `src/app/(admin)/layout.tsx`: add the five fields to the author select it already runs; content counts are already loaded for A (also load them for a super admin's own account). Pass `setUp` to the sidebar.
- `buildAdminNav`: new option `hideGettingStarted` → that item's `inMenu = false` (so search still lists it).
- Super admin: the rule applies to your own account too; while impersonating, the author's state.

### Optional, same change (small)

Make the Getting Started page's "Your first …" section follow the menu's content types (A) instead of `creatorType`, so an author who ticked Music sees "Add your first music list" there too. The dashboard checklist would stay on `creatorType` unless we decide otherwise.

### Tests

- `isAuthorSetUp`: each essential missing → false; all five → true; whitespace-only bio/contact email → false.
- `buildAdminNav({ hideGettingStarted: true })`: Getting Started not in menu, still in the built list.

### Verify on staging

- Your account (set up): no Getting Started in the menu; Ctrl+K finds it; the page shows the "You're set up" line.
- Impersonate an author missing a bio: Getting Started is in the menu.

## Later (not in this plan)

- **F. Page merges:** Appearance + Branding into "Design"; Search Engines + SEO Audit into "SEO".
