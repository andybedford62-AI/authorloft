# AuthorLoft — Changelog

Internal record of features shipped, newest first. This is the engineering/product
log; the **customer-facing** version lives on the public News page (`/news`).

AuthorLoft is continuously deployed (dev → staging → prod), so there are no formal
version numbers — entries are grouped by date. Dates from May 20, 2026 onward are
sourced from git commit history; earlier milestones come from project records.

**How to maintain:** when you ship something noteworthy, add a bullet under today's
date (create a new date heading if needed). Roll big efforts up into one feature
line rather than listing every commit.

---

## December 3, 2026 (night) — {{firstName}} in newsletters, print explainer refreshed (in prod)

- **`{{firstName}}` in author newsletters** (`src/lib/newsletter-personalize.ts`): works in the subject and body, replaced per subscriber with the first word of their name (HTML-escaped). A blank name reads "there", or the author's own fallback with `{{firstName|Reader}}`. Test sends use the author's own first name. Hint under the composer body. Tests: `newsletter-personalize.test.ts`.
- **Print fulfilment explainer brought up to date** on `/sell-books-directly` (section, formats bullet and FAQ) and the `/pricing` note: it described the old flat shipping fee and a fixed 6-country list. Now explains author-set shipping rates per country (first copy + each additional copy, optional free-over), country picked in the cart, what the author does, and what it costs. The `/pricing` note links to the explainer.

## December 3, 2026 (evening) — Classic heading font, privacy/terms wording, build-skip fix (in prod)

- **Classic-theme author sites now show headings in Playfair Display** as designed. The font variables were only declared on `<body>`, so the theme's `:root` heading font was invalid and headings fell back to Inter. Themes that set their own heading font are unchanged.
- **Legal wording** for today's release: Cloudflare Turnstile added to the Privacy Policy code default and to the `/gdpr` and `/us-privacy` processor lists; storage-allowance paragraph added to the Terms code default. Live Terms/Privacy are DB-stored: paste sheet in `docs/LEGAL_UPDATE_DEC3_2026.md` (also carries the music play-counts paragraph, which was in code since Sept but never pasted).
- **Vercel build-skip fix** (`scripts/vercel-ignore-build.sh`): the ignored-build check now compares against the last deployed commit (`VERCEL_GIT_PREVIOUS_SHA`) instead of only `HEAD^`, and builds if that commit is unknown. Before, a docs-only commit pushed on top of a code commit skipped the build, so the code never deployed (it happened to the Classic font fix).

## December 3, 2026 (later) — Captcha, plan storage limits, Founding Members page (in prod)

- **Cloudflare Turnstile captcha** on email sign-up, the marketing contact form and author-site contact forms on `*.authorloft.com` (`src/lib/turnstile.ts`, `src/components/turnstile-widget.tsx`). Checked server-side and fails closed. Author custom domains skip it (the widget is registered for authorloft.com only); the author-site contact API also gained an IP limit (10 per hour). Needs `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` in Vercel. CSP allows `challenges.cloudflare.com`.
- **Plan storage limits enforced** (`src/lib/storage-quota.ts`): Free 100 MB, Standard 5 GB, Premium 50 GB, summed from the author's folder in Supabase Storage. Uploads that would go over are refused with a clear message and an upgrade link; nothing stored is ever deleted. Covers the 12 form uploads, the 4 direct-to-storage signed URLs (declared size) and a real-size check after book-file/preview uploads. Super admins are exempt; a failed usage read allows the upload. Decimal units, matching pricing.
- **Storage usage bar** in Settings ("X of Y used", amber at 80%).
- **Founding Members page** `/founding-members`: lists Founding Members who opted in through Settings → Marketing Showcase, with their photo or cover, "founding member since", and their approved testimonial if they sent one through /share-your-story. Noindex and out of the sitemap until 3 founders are listed.
- Tests: `turnstile.test.ts`, `storage-quota.test.ts`.

## December 3, 2026 — One setup checklist, "Need a hand?", no day-14 delete (in prod)

- **One rule for "set up"** (`src/lib/setup-status.ts`): email verified, bio, photo or logo, contact email, and one book, course or music list (drafts count). Used by the dashboard, the Getting Started page and the admin menu.
- **Dashboard "Finish setting up" card** lists only the essentials still missing, each with a "Do it" link, and stays until all five are done (it used to disappear after the first book even with no bio). Replaces the setup window's fallback card and the dashboard's unused required list; the "Next steps" card is unchanged. PostHog `onboardingComplete` now uses the same rule.
- **Getting Started:** "Essentials" section at the top, everything else marked optional; "Add your first …" follows the menu's content types instead of the sign-up choice; a "You're set up" line once done.
- **Getting Started leaves the menu once set up** (admin menu plan G); still opens by URL and in Cmd/Ctrl+K.
- **"Need a hand? Ask us"** on every setup-window screen opens a support ticket (new tab) pre-filled with "Question" / "Help getting set up".
- Tests: `setup-status.test.ts`.
- **Stalled accounts are no longer auto-deleted at day 14** (decision, onboarding item 7). The delete step had failed every night since September on the impersonation-log foreign key, so nothing was ever deleted; it's now removed. Day-3 and day-7 reminders stay; the day-7 email no longer says the account "will be automatically removed in 7 days" — it says the account stays open and they can reply to close it.

## December 2, 2026 — 30-day Standard start / Christmas Special (in prod)

- **Now the normal sign-up process, always on:** every new account starts with 30 days of Standard, then Free. The holiday name has its own end date (Christmas Special until Jan 6 2027) and the promo returns to the plain "30-day Standard start" in navy and gold by itself. Super Admin panel reorganised (free days, optional stop date, holiday name + end date). Terms section reworded for every new account.

- **New accounts start on Standard for 30 days, then move to Free automatically** — no card, nothing to cancel, nothing deleted. First run is the **Christmas Special** (prod launch to Jan 6 2027). Existing Free authors can opt in once from a banner in admin.
- **Told plainly everywhere:** sign-up box and Terms tick-box wording, pricing page, a banner on every admin page with the end date, the setup window, a personal **What changes** page (`/admin/plan-change`), and the 7-day reminder and "now on Free" emails, which list exactly what changes for that author.
- **Super Admin:** Platform Settings → **Standard Start** (name, days, last day, on/off, counts); **Run plan checks now** on an author runs the trial expiry and grace checks for that author only.
- New Terms section "Introductory Standard Period" in the code default; paste text in `docs/TERMS_STANDARD_START_SECTION.md`.
- Plan: `docs/STANDARD_START_PLAN.md`. Tests: `standard-start.test.ts`.
- **Prod:** promoted Dec 2 (`52bcf76a`). Permanent Terms section saved on prod and verified live. End-to-end downgrade test passed on a throwaway author (since deleted).
- **Promo made to stand out:** holiday-styled card (red with gold border and a candy-cane stripe, "Start my 30 days free") right under the hero on the homepage and pricing page and on the sign-up page; a dismissible bar across the top of every marketing page, loaded in the browser from `/api/public/standard-start` so it switches off by itself when the offer ends. Admin banners use the same colours. Holiday styling applies when the offer name is a holiday one; otherwise navy and gold.

## December 2, 2026 — Simpler setup for new authors (in prod)

- **Fix: paying during a trial no longer gets you moved to Free.** Subscribing through Stripe left the trial fields set, so `cron/expire-trials` would have moved a paying author to Free on the trial end date (4 authors on hand-granted trials; first ends Dec 24). The webhook now ends the trial on subscribe and on plan change; the cron never warns or downgrades an author with a subscription (it puts them back on the plan they pay for, e.g. after a Premium trial); Super Admin "clear trial" does the same. `src/lib/trial.ts`, tests in `trial-paying-author.test.ts`.
- **Appearance opened to Free authors:** the Feature Gate was still Standard (saved Aug 17) even though the page already limits Free to the 3 base themes (plus music palettes for Free musicians). Live gate and code default now Free; `/features` theme counts corrected (15 → 23).
- **"View your live site" is now a button** in the admin sidebar (deep blue with gold edge, both admin themes) instead of a small text link.
- **Setup window is content first:** What will you create? → first book, course or music list (title only) → About you (optional, "Skip for now") → Your site is live. The 30-character bio is no longer required before the first book, and each step saves when finished, so closing the window loses nothing.
- **Music inside the setup window:** album or playlist name plus one optional track link, instead of leaving for the full music form.
- **Terms on Google sign-up:** one Terms box at the top of the register page now covers Google too; "Sign up with Google" stays disabled until it is ticked and the acceptance is recorded on the account, so Google sign-ups skip the separate "One last step" page. `/accept-terms` remains for Google from the login page.
- **Setup step events in PostHog** (sent server-side, fixed names only): `onboarding_step_viewed`, `onboarding_step_completed`, `onboarding_step_skipped`, `onboarding_closed`, each with `step` and `creator_type`. `google_signup_completed` now carries `terms_ticked`.
- Dashboard "Finish setting up" list now shows the content step before the bio.

## December 2, 2026 — Super admin menu regrouped

- **Menu group headings tinted** (beige; pale purple in the Platform menu) so they read apart from the links below.
- **"What's new" banner stands out:** deep blue background, gold bottom border and gold button, a "New" badge, white title. The old pale gold matched the cream admin page.
- **Platform menu regrouped** (27 → 23 links): Authors; Plans & Billing; Site Content (Blog & News, Guides, Help Articles, FAQs, Resources, Content Categories); Audience & Social (News Subscribers, Resource Downloads, Social Media, Social Promote); Platform (Genres, Course Categories, Platform Legal, Platform Settings). All groups open by default. No URLs changed.
- **Social Promote is one menu link with five tabs** (Platforms, Promo Types, Prompts & Test, Generation Log, Settings) via a shared layout; `/super-admin/social-promote` now opens Platforms instead of a 404. Plan: section E of `docs/ADMIN_MENU_SIMPLIFICATION_PLAN.md`.

## December 2, 2026 — Simpler admin menu

- **Admin menu shows only what an author creates.** Books, Courses and Music items appear when the author signed up for that type, has any content of it (drafts included), or ticked it in the new **Settings → Account → What do you create?** (new `Author.adminContentTypes`, migration `20261202_author_admin_content_types`). A type with content can't be unticked. "+ Add …" link under Content. Hidden pages still open by URL and are listed in Cmd/Ctrl+K as "Not in your menu". Super admins see everything on their own account and the author's menu while impersonating.
- **Regrouped author menu:** pinned Dashboard / Getting Started / Analytics / Messages; Content; Website (now incl. Reader Privacy); Marketing (all promotion tools, incl. Discount Codes); Sales (Orders, Invoices & Tax); always-shown AI Assistant / SEO Audit / Settings / Help & Support. ARCs gets a menu item; Book Promo its own icon. No URLs changed. Locked items move to the end of each group.
- **"My site / Platform" switch for super admins:** one menu at a time, chosen by the page (`/super-admin/*`, `/admin/genres`, `/admin/course-categories` = Platform).
- Sidebar and Cmd/Ctrl+K build from one function (`buildAdminNav`). Help Centre articles ha21, ha30, ha31 updated to the new menu paths. Plan: `docs/ADMIN_MENU_SIMPLIFICATION_PLAN.md`.

## December 2, 2026 — Book Promo opened to all paid authors; own Feature Gate; security updates

- Book Promo page moved to `/admin/book-promo` (old `/admin/press-kit` redirects, query string kept); its Feature Gate key is now `/admin/book-promo`. API routes stay at `/api/admin/press-kit/*`.
- **Mass Email "All Paid (Standard + Premium)" audience:** one send reaches every paid author (authors on a trial count as paid, because a trial switches their plan). Opted-out, unverified and inactive authors are still skipped. A generic "Announcement: New Feature" template was added to the template list.
- **What's new announcements:** Super Admin → Announcements writes a banner (title, message, optional button, plans, start/end) shown at the top of every author admin page until the author dismisses it. One at a time, newest first; no end date = 30 days; dismissals aren't recorded while impersonating. New tables `Announcement` + `AnnouncementDismissal` (migration `20261202_announcements`, anon SELECT-only).
- **Book Promo is open to every author whose plan meets its Feature Gate** (Standard and Premium by default). The `PRESS_KIT_PREVIEW_AUTHORS` preview list is removed from the sidebar, Cmd/Ctrl+K search, page, APIs and `required-env.json`.
- `/features` has a Book Promo row (ticks follow the Super Admin gate) and it's off "On the Roadmap". Saving Feature Gates now refreshes `/features` straight away.

- Book Promo now has its own row in Super Admin → Feature Gates (default Standard), separate from Media Kit. Sidebar, page and all three API routes read it server-side (`checkFeatureAccess` in `src/lib/feature-gates-server.ts`); the locked message names the required tier. The preview list (`PRESS_KIT_PREVIEW_AUTHORS`) still applies on top.
- The "Open Media Kit PDF" button on Book Promo only shows when the plan includes Media Kit.
- Next.js 16.2.0 → 16.4.6 (critical advisories fixed) and `npm audit fix` (64 → 15 advisories). In prod Dec 2.

## December 1, 2026 — Press Kit (New), Phase 2: flyer export, preview only (dev/staging)

- One-page 4:5 flyer (2400×3000) with on-page preview and PNG / PDF download.
- QR code to the book page; background image upload (navy gradient if none).
- Gold accent by default; a Premium custom accent colour replaces it.
- Retailer button text is reduced to store names; Goodreads is not listed.
- Export is refused, with the reason, if there is no cover or text would be cut off.
- Button renamed to "Open Media Kit PDF". The Media Kit itself is unchanged.
- More book page data: tagline from a short opening line, series, ISBN, sale prices where there is no list price, and a reader review when there are few highlights.
- Form boxes are prefilled from the book page and profile; unchanged text keeps following them.
- Six colour palettes per book (Classic Gold stays the default): Noir Crimson, Rose & Plum, Cyan & Indigo, Emerald, Sunny Skies.
- Background scene and Mood boxes hidden (data kept) until the art prompt button is built; see backlog.
- Public Media Kit download no longer kept for an hour by browsers (5 minutes on the CDN), so a fixed PDF shows straight away.
- Fixed the Media Kit PDF showing blank spaces for the author photo and book covers (images are now converted to JPEG for the PDF).
- Renamed to Book Promo. The heading printed on it is editable per book (up to 20 characters).
- Premium styling: metallic gold (or the Premium custom colour), silver title, social media icons, format and email icons, column dividers and a gold photo ring. A number-only Facebook profile now shows the author's name.
- Replacing or removing a background now deletes the old file from storage.
- Fixed downloads timing out on books with highlights: simpler text layout, text sized to fit, and download buttons that show progress and block repeat taps. Each highlight line now sits under its heading.
- Fix: a long profile bio or description is trimmed to whole sentences instead of blocking the flyer.
- Long description used when the short one is under 80 words; ISBN also read from the Amazon ID box.
- Live word and character counters, save blocked over the maximum, and help text for highlights.
- Text is enlarged when there is little of it; square covers no longer leave a gap.

## December 1, 2026 — Press Kit (New), Phase 1: preview only (dev/staging)

- **New Admin → Press Kit (New) page beside Media Kit.** Per-book entries (tagline, synopsis, five highlights, bio, per-format ISBNs, QR link and label, art scene and mood) with a missing-field list and a link to the original Media Kit PDF. No flyer output yet (Phase 2).
- **Preview only:** visible to author slugs in the optional `PRESS_KIT_PREVIEW_AUTHORS` env var, on plans with `mediaKitEnabled`. The original Media Kit page and PDF are unchanged.
- **Branding → Social & Contact gains a TikTok URL**, also included in the data export.
- **Under the hood:** new `BookPressKit` table and `Author.tiktokUrl` (migration `20261201_book_press_kit`, applied to Supabase before the push). Spec: `docs/PRESS_KIT_SPEC.md`.

## November 30, 2026 — Support tickets + branding save fix (dev/staging)

- **Author support requests now go to a Super Admin-only ticket queue.** Help & Support → Contact support gains a Request type (Issue / Idea or enhancement / Question). Submitting creates a `SupportTicket` (new table, migration `20261130_support_tickets`, applied to Supabase before the push; anon is SELECT-only, RLS on) and still emails the chosen Support Email. They no longer land in the Messages inbox; reader messages and the marketing Contact form are unchanged, and old `[Author Support …]` messages were left where they are.
- **Super Admin → Authors → Support Tickets:** filter by status/type, change status (Open / In progress / Resolved / Won't do), private dev notes, and one reply per ticket that is emailed to the author (reply-to = platform contact email) and shown under "My requests" on the author's Contact support tab. No threads, numbering or assignment (deliberately lean).
- **Fix:** FREE-plan authors got "Author Left and Author Right hero layouts require a Standard or Premium plan" on every bio/profile save (the DB default is `author-right` and the form re-sends it). The gate in `api/admin/branding` now blocks only an actual layout change (e99ff9fb).

## November 24, 2026 — Sales page: "Thank & ask for feedback" follow-up (in prod)

- **Authors can thank a buyer and ask for a rating from Admin → Sales.** Each completed order with a buyer email and a book or course gets a "Thank & ask for feedback" link. It opens a pre-filled, editable message (greets the buyer by first name, names the title(s), invites a quick rating, invites a reply). Send emails the buyer a "A note from {author}" email with a "Rate {title}" button per item (up to 3). Replies go to the author's contact email (fallback: account email); sent as "{author} via AuthorLoft".
- **Lands straight on the review form.** Book links go to `/books/{slug}#write-review` (the rating pop-up now opens automatically on that hash); course links go to `/courses/{slug}#feedback`. Ratings arrive through the existing moderated reader-feedback flow, so nothing new to approve elsewhere.
- **One send per order.** New nullable `Order.followUpSentAt` (migration `20261124_order_follow_up_sent_at`, applied to Supabase before the push). The row shows "Asked Nov 24" and "Send again" (explicit; warns it emails the buyer twice). The send is claimed before the email goes out and rolled back if the email fails. Links are built server-side from the DB, never from the client.
- **Timing hint, not a block:** "Bought 2 days ago. Readers usually need about a week…", or "This print order hasn't shipped yet."
- **Deliberately not a newsletter:** one order at a time, no unsubscribe footer (personal 1:1, like other author sends), not filtered on the author's mailing list (unsubscribing deletes the Subscriber row, so a missing row can't be told apart from an older buyer who was never added).
- **Plan:** same tier as the Sales page (Standard and up). `/features` row and `docs/FEATURE_MATRIX.md` updated. Files: `mailer.ts` (`sendFeedbackRequestEmail`), `api/admin/orders/[id]/feedback-request`, `order-feedback-control.tsx`, Sales page.

## November 24, 2026 — Author buyer thank-you note (in prod)

- **Authors can write a personal thank-you that buyers see after a paid purchase.** Settings → Communications → "Buyer thank-you message": plain text (1,500 chars), `{{firstName}}` supported, "Send me a test" previews it to the author's own email. It appears as "A note from {author}" in the order confirmation (book and bundle purchases) and the paid course access email. Free downloads and free enrollments don't include it.
- **Replies reach the author.** Only when a note is set, the buyer email's Reply-To is the author's `contactEmail` (fallback: account email) and the footer says "Reply to this email to reach {author}". Authors with no note are unchanged (replies still go to the platform address).
- **Under the hood:** new nullable `Author.thankYouMessage` (migration `20261124_author_thank_you_message`, applied to Supabase before the push). `getBuyerThankYou()` + note block in `mailer.ts`; the three purchase branches in the Stripe webhook pass it; routes `api/admin/settings/thank-you` (GET/PUT) and `/test`; UI in `buyer-thank-you-settings.tsx`. Not gated by plan — shown wherever direct sales are on. `/features` row and `docs/FEATURE_MATRIX.md` updated.
- **Not tested with a real purchase.** Staging uses live Stripe keys and the prod DB (see backlog), so only the preview email and typecheck were exercised before prod.

## November 22, 2026 — Google Ads beacon CSP fix + LCP alert guard (in prod)

- **CSP now allows `https://pagead2.googlesyndication.com`** in `img-src` and `connect-src` (`next.config.ts`). The gtag page_view/conversion beacon (`/ccm/collect`) was blocked on every page load. Consent mode still applies (`npa=1`), so counts depend on consent. If staging shows further blocked Google hosts (e.g. `www.googleadservices.com`), add them the same way.
- **PostHog "Mobile homepage LCP above 4,000ms" alert** (insight `CEagDuFm`) now returns 0 until 100+ samples in the 14-day window, and shows the sample count. It fired at 4,788ms on ~28 samples; a lab test of the mobile homepage showed LCP ~0.6s (logo text, no hero image), so it was sample noise. Changed in PostHog directly, no code.

## November 20, 2026 — Cinematic compaction + wide hero banners (in prod)

- **Cinematic homepage made more compact.** Hero is ~33% shorter (`clamp(390px, 54vh, 620px)`) with headline, subhead, CTAs and padding scaled to match; the gold "new release" eyebrow line in the hero was removed (the Featured Release section below is unchanged). "The Shelf" shows the first 4 books only (no series filter pills; `CinematicBooksFilter` gained `showFilters`; "All books" link now always visible; heading is "From the shelf"). "Choose your series" is now a single-row snap-scroll carousel with ~25% smaller cards and arrows that appear only on overflow (new `cinematic-series-carousel.tsx`).
- **Author name in the nav is 50% larger** (`text-sm` → `text-[21px]`, icon `h-6`) — shared nav, so every template. Authors using an uploaded logo image are unchanged.
- **Cinematic hero uses a wide banner full-bleed.** `author.heroImageUrl` (recommended ~1900×800, author on the right, dark empty left) fills the hero behind the text with a navy left gradient. With no hero image set, the profile photo falls back to a shrink-wrapped, uncropped portrait box with a left fade. No new DB field — it reuses the existing Hero Image.
- **Bold / Classic hero photo column** (`HeroBanner` author-left/right layouts) now anchors the crop at `object-[92%_center]` so a wide banner shows the face instead of the empty dark half. Portrait photos are unaffected. Limitation: the anchor is fixed, so a banner with the author on the left crops wrong (focal-point setting would fix this; see backlog).
- **Branding → Hero Photo:** upload hint now recommends a landscape ~1.4:1+ image (e.g. 1900×800) with the author on the right, plus a collapsible, copyable **image prompt** authors can paste into an AI tool with their own photo attached.
- Commits: `022ba125`, `8cca7f5e`, `1946f269`, `eb3b6116`, `14a05278`, `04afbe3b`. Tested on staging by Andy, promoted to prod, no errors.

## November 18, 2026 — Homepage SEO tidy-up (from a Ranked.ai scan)

- **Audit triage.** Checked the Ranked.ai report against the live site: structured data (Organization, WebSite, SoftwareApplication, FAQPage, HowTo), canonicals on every page including author subdomains, `og:type`, and unique titles were all already in place — those findings were scanner false positives. Backlink findings matched the Sept diagnosis (nofollow directory links, no editorial links).
- **Homepage meta description trimmed** from 189 to 136 characters so it isn't truncated in search results. OG/Twitter descriptions reuse the same string.
- **Homepage H1 spacing.** Added a space between the two H1 sentences (they were separate block spans, so text extractors read "direct.Keep").
- **Homepage OG image now served from our own domain** (`public/og-home-2026-11.jpg`, copy of the Supabase image); `SeoConfig` row `home` updated to the relative path after the file was live on prod. A future Super Admin upload will write a Supabase URL again.
- **HeyCatch guides removed.** The trial was stopped Nov 16 and the 5 API-fed articles under `/blog/guides` drew no traffic. Deleted `src/lib/heycatch.ts` and both `/blog/guides` pages, the sitemap block, the "Browse our guides" link on `/blog`, the "Blog Guides" site-pages entry, and `HEYCATCH_API_KEY` from `required-env.json`. `/blog/guides` and `/blog/guides/:slug` now permanently redirect (308) to `/guides`. No DB data existed (articles were read live). **Kept:** the `@heycatch/sdk` analytics integration and the `/a`–`/z` short-link attribution redirects. **To do in Vercel:** delete the `HEYCATCH_API_KEY` env var.
- **Build fix.** `a75c8068` overwrote `music-track-list.tsx` with `PLACEHOLDER` and broke the Vercel build. File restored from `829950ef` (`93a83dd7`). The per-track artwork list that commit described was never shipped and is intentionally not being rebuilt (list view was dropped Nov 7).

## November 7, 2026 — Music cover sizing

- **Music index cards are now 16:9** (was square), so a 16:9 cover shows in full on both `/music` and the list detail header instead of being side-cropped. `CoverUpload` gained an optional `hint` prop; the music form tells authors to upload 16:9, ~1600×900, key content centred.
- **Bookstore music cards are 16:9** (was square) to match the author-site music pages; wide covers no longer side-cropped.
- **Music list pages share one layout.** Albums, EPs, singles and playlists all render the square artwork-card grid (previously albums/EPs/singles used a numbered list with small thumbnails). Tiles are `aspect-square` + `object-cover` (no blur/padding bars); play/open button and "Playing" pill sit lower-right. Removed `TrackRow` and the `layout` prop of `MusicTrackList`.

## November 2, 2026 — Vercel usage: cache maintenance check in proxy

- **Consent banner can no longer be dismissed.** Removed the X in `consent-banner.tsx`; the visitor must choose Accept or Decline, so the choice is always stored and the banner doesn't return on later visits. Tracking was already off until Accept.

- **Content pages moved to ISR.** `blog/[slug]`, `news/[slug]`, `guides/[slug]` and `author/[slug]` were `force-dynamic` (a function + DB query per visit, bots included); now `revalidate = 3600`. New `src/lib/revalidate-content.ts` (`revalidatePosts()` / `revalidateGuides()`) is called from every Super Admin post and guide create/update/delete so edits still show immediately. **Any new write path for posts or guides must call it.**
- **Longer `revalidate` (60 → 3600)** on the 13 landing pages (SEO saves already revalidate their path), `/features`, `/pricing`, `/faq`, `/news`, `/guides`. Left at 60: `/`, `/blog` (also reads HeyCatch), `/pricing/calculator`, `/resources`, `/resources/[slug]` — fed by author activity or paths with no on-demand revalidation. `POST /api/super-admin/plans` now also revalidates `/features`. Motivation: ISR Writes appeared Oct 22 at 6–10k/day (Vercel cost export).
- **Maintenance lockout fixed.** While maintenance mode was on, the proxy redirected `/super-admin`, `/login` and the toggle's own PATCH to `/maintenance`, so it could only be cleared in the DB (staging and prod share one DB, so prod went down too). `/login`, `/api/auth/`, `/super-admin` and `/api/super-admin/maintenance` are now exempt (each enforces its own auth). Removed the dead "browse the homepage" link from `/maintenance` (it was redirected too).

- **Maintenance check cached in `proxy.ts`.** The proxy used to fetch `/api/maintenance-check` on every request (page views, prefetches, bots), each an ISR read. It now caches the answer in memory for 15s per instance (5s on failure, still fails open) and shares one in-flight lookup. Toggling maintenance mode can lag up to ~30s. Prompted by Vercel's Data Cache → Runtime Cache billing migration; follow-ups in `docs/FEATURE_BACKLOG.md`.

## October 30, 2026 — Super Admin: Platform Site Pages card

- **Platform Site Pages card** on `/super-admin`: pills for every public marketing page (fixed pages, 13 solution pages, compare pages), blog/news/guides counts, and a copyable `/sitemap.xml` pill. Mirrors the author dashboard's "Your Site Pages" card in Super Admin dark styling.
- **One list for fixed pages.** `PLATFORM_STATIC_PAGES` in `src/lib/site-pages.ts` now feeds both the card and `api/internal/sitemap/route.ts`, replacing the hard-coded entries there. Add new fixed public pages in that list only.

## October 27, 2026 — Newsletter: test send, drafts, templates, scheduling

- **Send test to me.** New `POST /api/admin/newsletter/test` emails one `[TEST]` copy (same HTML as the real send) to the author's login address; no Campaign row or send logs; rate-limited 10/hour.
- **Autosaved drafts.** New `NewsletterDraft` table; composer autosaves ~2.5s after typing stops, "Your drafts" list to resume/delete (confirm), max 25. A draft is consumed when sent or scheduled.
- **Templates.** New `NewsletterTemplate` table ("Save as template", max 30, delete with confirm) plus 5 built-in starters (New release, Cover reveal, Sale or special, Monthly update, Behind the scenes) in `src/lib/newsletter-starters.ts`.
- **Scheduled sends.** `Campaign.status` (SENT/SCHEDULED/SENDING/FAILED, existing rows default SENT) + `scheduledFor`; hourly cron `/api/cron/send-scheduled-newsletters` (:10) claims rows atomically SCHEDULED to SENDING so a retry can't double-send. Cancel from History turns the send back into a draft. Sends land within about an hour of the chosen time.
- Send logic and email HTML moved out of the send route into `src/lib/newsletter-send.ts` / `newsletter-email.ts`, shared by send-now, cron and test. Migration `20261027_newsletter_drafts_templates_schedule` (applied to Supabase ahead of code; includes GRANTs for both new tables). `/features` row and `docs/FEATURE_MATRIX.md` updated.

- **One list, three pillars (Oct 27, later).** Subscribers keep one list per author; `Subscriber.categoryPrefs` now also carries content-type tags `courses` (existing), `music` and `blog` (empty = everything, unchanged). Signup modal shows Courses / New music / Blog & news chips only for content the author actually offers (derived from the footer nav links); composer "Send to" chips and the Subscribers tab/CSV show the tags with readable names (`src/lib/newsletter-interests.ts`).
- **Music signup box** on `/music` and each list page (`MusicNotify`): email-only, double opt-in, and a new `mergeInterests` mode on `/api/newsletter/subscribe` that ADDS `music` without overwriting an existing subscriber's interests or name.
- **One-click announce, shared sender.** New `src/lib/announce-send.ts` (`sendAnnouncement`) now powers three one-time sends to "everything" + tag subscribers: course announce (refactored onto it, same email), **music list** `POST /api/admin/music/:id/announce` (reuses `Course.courseAnnouncedAt` as the once-only guard; "Announce this release" panel in the music editor), and **blog/news posts** `POST /api/admin/blog/:id/email` (opt-in checkbox in the post form, off by default; new nullable `Post.emailedAt` guard, migration `20261027_post_emailed_at`, applied ahead of code). Author posts only; the platform blog/news are unchanged.

- **New-track notices for music lists.** After a list is announced, tracks added later can be emailed to subscribers: a "Notify subscribers about N new tracks" button in the music editor, plus an opt-in per-list "Auto-notify" toggle handled by the daily cron `/api/cron/notify-new-tracks` (15:00 UTC; one batched email per list, only if 24h+ since the last notice and the list wasn't edited in the last 2h). Tracks are recognised by link (`trackStatKey`, title fallback) because the editor recreates track rows on every save; `Course.notifiedTrackKeys` is the announced baseline, set at announce time, or snapshotted on the first save for lists announced before this shipped. New nullable/defaulted `Course` columns `notifiedTrackKeys`, `trackBaselineAt`, `trackNoticeAt`, `autoNotifyTracks` (migration `20261027_music_track_notices`, applied ahead of code). Shared logic in `src/lib/music-notify.ts`; routes `/api/admin/music/[id]/track-notices` (GET status / POST send / PATCH toggle).

## October 26, 2026 — Music: per-song genre

- **Optional genre on each music track.** New nullable `CourseLesson.genre` (free text, one per song, max 50 chars; migration `20261026_course_lesson_genre`, applied to Supabase ahead of code). Genre input in the music editor's track row; shown as a pill on playlist cards, inline in album/EP rows, and in the Now Playing player. Bookstore music cards show up to 3 distinct genres from the list's songs. `/features` Music Player row and `docs/FEATURE_MATRIX.md` updated.

## October 26, 2026 — Legacy cover re-save, batch 1 (Supabase egress)

- **Book, course and bundle covers converted to resized WebP.** 27 referenced `book-covers/*/covers/*` PNG/JPEG originals (26.5 MB) were re-encoded to WebP (max 2000px, aspect kept, 1-year cache; 3.7 MB total) and uploaded at **new `.webp` paths**; `Book` (20), `Course` (6) and `Bundle` (1) `coverImageUrl` rows now point at them. Old files are intentionally left in place for about a week before deletion. Full local backup of the bucket and the dry-run report are in `Downloads\supabase-backup-2026-10-26\`. Remaining batches: blog covers, profiles/hero/logos/blog-images, OG share images (stay JPEG), small buckets.

- **Batch 2 — SEO share images.** 15 `SeoConfig.ogImageUrl` PNGs (12.1 MB) re-saved as 1200x630 JPEGs (q80, 0.8 MB total) at new `.jpg` paths with a 1-year cache; rows updated to match, old PNGs kept. Targets the Facebook crawler traffic that made up ~80% of image egress. Not yet re-scraped in Facebook's Sharing Debugger. Note: the homepage share image still carries the old "You wrote the book. They keep the reader." headline.

- **Batch 3 — blog and news covers.** 36 `PlatformPost.coverImageUrl` PNGs (54.6 MB) re-saved as JPEGs (max 1600px, q80, 4.6 MB total, each under 200 KB) at new `.jpg` paths with a 1-year cache; rows updated, old PNGs kept. JPEG rather than WebP because a post's cover is also its og:image/twitter image for social crawlers. 2 tiny `PlatformResource` logos and 4 already-WebP covers left alone; 44 unreferenced blog files are deletion candidates pending approval.

- **Batch 4 — author profile/hero/logo and embedded images.** 18 referenced files (12.5 MB to 1.5 MB): 5 author profile photos to JPEG (max 1200px), Anthony Bedford's hero to WebP, his logo kept as an optimised PNG (`-opt.png`, because newsletter/course emails render it and some mail clients can't show WebP), 9 course-lesson HTML images and 1 blog-post image to WebP, 1 author post cover to JPEG (also its share image). 17 rows updated (`Author`, `Post`, `CourseLesson.contentHtml`, `PlatformPost.content`); old files kept. After this, all 128 distinct `book-covers` URLs referenced from those tables exist in storage. Still on legacy files: `marketing/hero-1788469065867.png` (platform hero), 2 tiny `PlatformResource` logos, and the smaller buckets (`book-previews`, `specials`, `flip-book-covers`, `author-assets`).

- **Batch 5 — book previews, flip-book covers, specials, platform hero.** 21 files (15.9 MB to 2.1 MB) converted to WebP in their own buckets at new paths with a 1-year cache; `BookPreviewMedia` (file + thumbnail key and URL), `FlipBook` (cover key and URL), `Special.imageUrl` and `PlatformSettings.marketingHeroImageUrl` updated; old files kept. `author-assets` skipped (all unused). Remaining legacy: ~260 unreferenced originals in `book-covers` (deletion deferred, would break old emails/social posts and is not needed for egress), 2 tiny `PlatformResource` logos, and one kept 125 KB cover JPEG.

- **Landing pages now re-render every 60 s.** The 12 solution landing pages (`/arc-management`, `/sell-books-directly`, `/book-pre-orders`, etc.) had no `revalidate`, so they were frozen at build time and a Super Admin share-image change never showed until the next deploy (the new JPEGs were still serving the old PNG). Added `export const revalidate = 60;` to each, matching `for-musicians`.

- **New homepage share image.** `SeoConfig.home` now points at `seo/og-home-1793035702000.jpg` (1200x630 JPEG, 60 KB, 1-year cache), a real screenshot of the current hero ("Authors: sell your books direct. Keep 100% and your reader list."), replacing the old image that still showed the retired "You wrote the book. They keep the reader." headline. Also: keyword-strip items no longer break mid-phrase (6b92195b).

---

## October 23, 2026 — HeyCatch audit fixes (84/100 re-audit)

- **Homepage:** hero keyword strip now names courses and music; real-count "N creators have launched a site" block with member faces above pricing (hidden until 5+ showcase authors); customer testimonial row moved directly under the product screenshots; SaaSHub proof badge now dated ("as of October 2026"); homepage Free tier label "/forever" (matches /pricing); FAQ schema capped at 5 questions.
- **Footer:** 16-link row regrouped into Product / Learn / Legal columns plus About and Contact.
- **/pricing:** price-stability line ("Prices as shown since September 2026 — changes announced on /news"); "vs BookAuth" link.
- **/compare/bookauth:** new comparison page (sitemap derives from `COMPARISON_SLUGS`); added to `llms.txt`.
- **/bookstore:** ItemList JSON-LD capped at 12 items per type to cut page weight.

---

## October 23, 2026 — Print shipping profiles (per-edition, per-country postage)

_Promoted to prod Oct 23, 2026 (dev head `c35352b1`). Migrations and Help Centre content were already applied to the shared database._

- **Shipping profiles replace the single flat fee.** Authors create named profiles (Paperback, Hardcover, Signed bundle…) in their own Settings → Shipping tab (also in the command palette), and can create one inline from a print edition's Direct Sales form ("+ New shipping profile…", plus a "Manage shipping profiles" link). Each profile has zones (country sets or a rest-of-world catch-all) with a first-item price, an additional-item price and an optional delivery-estimate note, plus an optional "free over $X" threshold. Each Print edition picks a profile (Books → edit → Direct Sales); an edition with no profile stays inactive. A country no zone covers cannot order that edition. Tables `ShippingProfile` / `ShippingZone`, `BookDirectSaleItem.shippingProfileId`, `Author.shipFromCountry`, `Order.shippingBreakdown` (snapshot of how postage was priced).
- **Plain-language profile form + Help Centre:** the profile editor is now "shipping within <your country>" + an "I also ship to other countries" switch, each with First copy / Each additional copy / Delivery time and a live worked example; free shipping and per-country prices sit under "More options" (they still save as ordinary zones, so checkout is unchanged). The country list always shows every country, marking ones already used. Five (?) tips (`shipping-*` HelpTooltips) and a guide article (`ha_print_shipping`, Payments & Stripe → Selling Books Directly) were seeded by `prisma/migrations/20261023_shipping_help_content` and are linked from the Shipping tab and the print-edition form. In a book's Direct Sales form the chosen profile now shows a "What buyers pay for shipping" summary (with a warning when the author's own country isn't priced), an "Edit these prices" link (warns when the profile is shared by several editions), and each print row shows what a buyer in the author's country pays (`src/lib/shipping-summary.ts`). The article is published in the shared DB, so it is visible in prod's Help Centre before this code is promoted.
- **Paperback vs Hardcover direct sales (fix):** every print direct-sale item used to land on the book page's Paperback card, so a hardcover edition could never show "Buy direct"/add to cart on the Hardcover card. `BookDirectSaleItem.printBinding` (`PAPERBACK`|`HARDBACK`, null = Paperback) now picks the card (`directSaleCardFormat(format, printBinding)` in `src/lib/book-formats.ts`); the print edition form has a "This print edition is a" choice. Existing editions stay Paperback until edited. Checkout, tax codes and shipping still treat both as `PRINT`.
- **Bundles + shipping:** a bundle's print editions are priced from their own shipping profiles (first-copy rate for the highest, additional-copy for the rest). The bundle form now says so and previews what a buyer in the author's country pays (warning when a print edition has no profile or no price for that country); the public bundle page shows the live shipping line from its country picker; and a free-shipping threshold counts each edition's share of the bundle price (`bundleShares` in `src/lib/shipping.ts`), not its list price, in both the cart preview and checkout. No bundle-level shipping profile yet (backlog if a set ships as one parcel).
- **Tax notice on every checkout:** a shared `TaxNotice` ("Prices don't include sales tax or VAT. Any tax that applies is calculated at checkout.") now sits under the buy button on the cart drawer, single-book buy section, bundle page and paid course page. Wording is deliberately conditional: tax is only added when the author has Stripe Tax active.
- **Rate rule (`src/lib/shipping.ts`, unit-tested):** the item with the highest first-item rate pays that rate, every other print item pays its own zone's additional-item rate; a profile whose print subtotal clears its threshold ships free.
- **Cart / buy page / bundle page:** a shared `ShippingPicker` asks for the delivery country (hosted Stripe Checkout can't vary rates by the address typed there, so the country is chosen first), previews postage via `POST /api/shipping/quote`, and `/api/checkout` recomputes it server-side. Stripe's address form is limited to the chosen country.
- **Migration backfill:** every author with a Print edition got a "Standard" profile = their old flat fee, once per order, to the six countries checkout previously allowed (US/CA/GB/AU/NZ/IE), so nothing changed until they edit it. `Author.printShippingCents` is now unused (drop in a later cleanup). Postage is still USD; author currency is a separate later phase.

## October 22, 2026 — HeyCatch-powered guides at /blog/guides

- **`/blog/guides` + `/blog/guides/[slug]`:** articles are read live from the HeyCatch API (`src/lib/heycatch.ts`, key in `HEYCATCH_API_KEY`, 120 s revalidate, never copied to the DB). Index = title/date/read time only; article page sanitizes `content_html` (keeps `id` on `h2` only), builds a Table of contents after Key takeaways, sets canonical/OG/JSON-LD and `lang`/`dir`. Errors/timeouts show an empty state, never crash the build. Added to the sitemap route. Lives beside, not instead of, the DB-backed `/blog` (separate path chosen so existing posts and slugs are untouched).
- **Heading + discovery:** heading and metadata say "independent creators" (not authors), and `/blog` shows a "Browse our guides" link only while HeyCatch has at least one article. Build fix: `revalidate` on the pages must be a literal number (an imported constant failed the Vercel build). Promoted to prod and verified Oct 22. On a 30-day HeyCatch trial; if not continued, export articles into `platformPost` first, then remove `src/lib/heycatch.ts`, the guides pages, the sitemap block and the `/blog` link.

## October 22, 2026 — Site audit fixes (heycatch website audit, 76/100)

- **Marketing pages now cacheable (D5.4, follow-up):** `MarketingNav` called `cookies()` + `getServerSession`, which made every marketing page dynamic (the audit's 1.8–2.8 s). The nav is now a plain server component; the signed-in name, Dashboard button, mobile-menu CTA and homepage hero nav read state in the browser via `useAuthState` (`use-auth-state.ts`, one request to the new `GET /api/marketing/auth-state`, `private, no-store`). The homepage also drops its own session read, so `revalidate = 60` takes effect. Trade-off: a signed-in author briefly sees Sign in / Start free before it swaps. Blog/guide/news article pages stay `force-dynamic`.

- **Hero (D1.1, D2.1):** h1 now "Authors: sell your books direct. / Keep 100% and your reader list."; subhead cut to two sentences leading with "Free to start, live in fifteen minutes." The retailer-pain paragraph moved to the "What actually changes" intro. Code fallback in `rebrand-hero.tsx`; live values are `PlatformSettings.heroHeadlineLine1` / `heroSubheadline`, updated by SQL.
- **Homepage title/meta (D5.1):** "Sell Books Direct from Your Own Author Website | AuthorLoft", description leads with keep-100% and owned-list.
- **Free-plan selling rule (FIT, D4.3):** one sentence everywhere — "All plans can sell eBooks via Stripe; print, audio and flipbook sales need Standard or Premium." Homepage FAQ row (DB), `llms.txt`, `llms-full.txt`. Pricing card, feature matrix and `/sell-books-directly` FAQ already said this.
- **Trust (D3.2, D3.5, D1.4):** new homepage sections — customer testimonials (renders only when non-founder `Testimonial` rows exist; none yet), a "new platform, here's what protects you" block built from existing guarantees, and a proof strip linking `/news`. Third-party listings go in `src/lib/third-party-proof.ts` (empty until real URLs exist).
- **`/compare` hub (D5.3):** icon-only table cells now carry real text (sr-only Yes/No/Limited) so the served HTML has verdicts.
- **Speed (D5.4, partial):** hero card stack mounts a card only once it is shown or next, not all 8 at first paint. Edge caching NOT done — the homepage reads the session, which makes it dynamic.
- **Mobile (D2.5):** pricing quick-comparison table scrolls instead of clipping the Premium column at 375px; footer links and social icons get taller tap targets.
- **`/compare` Music tab:** rebuilt against Suno, Udio, Donna, Spotify and Bandcamp (was Linktree, Feature.fm, Bandzoogle, Beacons). AuthorLoft shown honestly as link-only: No on hosting audio, AI music and auto-posting to social; Yes on own website, albums/playlists, link-out, share kit and AI promo posts. Competitor cells come from official help pages and App Store listings (Donna, Udio) read Oct 22 2026; re-check before editing. Data in `src/lib/compare-hub-data.ts`.
- **Homepage copy follow-ups (D2.B, D1.3, D3.3):** new "Probably not the right fit if…" block above pricing (marketplace, hosted audio, newsletter-only); the Course Creators card now tells the book-then-course job ("Sold the book? Offer the course next…"); founder note gets a "See what I've shipped lately →" link to `/news`. Founder block also links Anthony's personal LinkedIn profile (footer keeps the company page).
- **Author-site footer:** "Powered by AuthorLoft" (link to authorloft.com) now shows on every plan; it was gated to Free (`author.plan.tier === "FREE"`), so Standard/Premium sites had no link back.
- **Testimonial submissions (heycatch D3.2):** new `/share-your-story` form (name, role, email, story, publish-consent checkbox, honeypot, 3/hour/IP rate limit; noindex, deliberately not in the sitemap) posts to `POST /api/marketing/testimonial`, which saves an INACTIVE `Testimonial` (quote HTML-escaped; new columns `submitterEmail`, `consentToPublish`, `source`, migration `20261022_testimonial_submissions`, applied first) and emails the Super Admin. Nothing is public until switched on in Super Admin → Settings → Testimonials, where submissions carry a "Submitted" tag with email and consent. Authors see a dismissible "Share your story" card (`ShareStoryNudge`) right under the dashboard header. Follow-up: page is labelled a testimonial page (one-line title via `MarketingPageHeader` `wide`), optional 1–5 star rating (`Testimonial.rating`, shown as stars on the homepage once live), and the submitter gets a confirmation email with a copy of what they sent. Tests: `src/__tests__/testimonial-submit.test.ts`. The form page's banner is tighter (`wide` header: wider subtitle, less padding) so the form starts higher. Homepage testimonials block tightened: eyebrow "From authors using AuthorLoft" only (big headline removed), compact cards (stars right-aligned on the name line), `auto-fill` grid so one testimonial stays card-sized, and a `quoteHtml()` helper that fixes curly quotes landing on their own lines (also used for the founder note). No photo upload yet: ask by email.
- **Sales page: abandoned checkouts hidden by default (`/admin/sales?view=`):** tabs Orders (default: everything except PENDING) / Abandoned checkouts (count) / All. New nightly cron `/api/cron/cleanup-abandoned-orders` (03:20 UTC, `vercel.json`) deletes PENDING orders older than 30 days, but first asks Stripe about each one's Checkout Session (on the author's own account for Standard authors) and KEEPS any that were paid or can't be checked, logging a console error, so a paid sale whose webhook failed is never erased. Tests: `src/__tests__/cleanup-abandoned-orders.test.ts`.
- **Print fulfillment + tax codes (follow-up to the shipping address):** (1) Checkout no longer labels everything `txcd_10401100` (Stripe: downloaded digital audio). `src/lib/tax-codes.ts` maps eBook `txcd_10302000`, Audiobook `txcd_10301000`, Print `txcd_35010000` (Books), shipping `txcd_92010001`; every code verified against Stripe's Tax Codes API. A bundle with a print item is split into per-item lines; an all-digital bundle stays one line. Courses still use the old code, flagged `COURSE_UNVERIFIED`. (2) Authors set a flat print shipping fee (Settings → billing tab, `Author.printShippingCents`), added once per order as a Stripe shipping option; the amount paid is stored on `Order.shippingCents`. (3) Admin → Sales: "Needs shipping" / "Mark as shipped" with optional carrier + tracking (`POST /api/admin/orders/[id]/ship`, `Order.shippedAt/trackingCarrier/trackingNumber`), buyer "has shipped" email, a "Print orders to ship" tile. Migration `20261022_print_fulfillment` (applied first). Tests: `src/__tests__/tax-codes-and-ship.test.ts`. One flat fee for every country; per-country rates and print-on-demand are in the backlog. **Untested with a real print sale.**
- **Print orders now collect a shipping address (heycatch FIT):** checkout adds Stripe `shipping_address_collection` (US, CA, GB, AU, NZ, IE) whenever a PRINT item is in the cart; the webhook stores it on the new nullable `Order.shippingAddress` JSON (migration `20261022_order_shipping_address`, applied to Supabase first); the author's sale email lists "Ship this copy to"; Admin → Sales shows it under the buyer; the buyer's confirmation shows "ships from the author" instead of a dead Download button. Helpers and tests: `src/lib/shipping-address.ts`, `src/__tests__/shipping-address.test.ts`. Copy: new "How print copies work" section + FAQ on `/sell-books-directly`, one-line note on `/pricing`. Author fulfils; no shipping fee is added at checkout. **Untested end to end** (staging uses live Stripe).
- **Mobile pass at 375px (D2.5) and page density (D2.3):** checked `/`, `/features`, `/pricing`, `/compare` on staging. No horizontal overflow; wide tables already scroll inside their cards. Fixed: inline links on the homepage (founder note, proof strip, "Learn more") now have 44px tap areas. `/features` groups are native `<details>` (first open) instead of four stacked tables. `/pricing` gets jump links (Plans / Compare plans / vs. the competition) and plan cards show 6 features with "Show all N features" below `md` (full list on desktop).

## October 21, 2026 — SEO audit fixes (heycatch audit, 84/100)

- **Code:** shared page header background image now has `width`/`height` (`marketing-page-header.tsx`, `c_image_dimensions`). Article closing block on blog and guide pages is a `<p>` with reworded copy, not a repeated H2 (`a_ai_slop`). `/about` has a "How we write and review articles" section (`#how-we-write`), and blog and guide bylines carry an AI-assisted-draft, reviewed-by line (`a_author_diversity`). Commits `7c7dc04b`, `8a9ea2f1`.
- **Redirects (`next.config.ts`, permanent):** 6 near-duplicate or thin pages (`blog/author-branding`, `blog/direct-sales-for-authors`, `guides/direct-sales-vs-amazon`, `guides/why-every-author-needs-a-website`, `news/whats-new-june-2026`, `guides/what-is-an-arc`) and 5 guides merged into three (`author-website-mistakes` + `best-author-website-examples` -> `author-website-homepage-checklist`; `getting-started-guide` -> `what-is-authorloft`; `welcome-email-sequence-for-authors` + `reader-magnets-explained` -> `building-your-first-author-email-list`). Commits `e8e9c0b7`, `5524d321`. The 11 old pages are unpublished in the CMS.
- **Content (database, live, no migration):** answer-first openings on 6 guides (`g_answer_first`); 10 pronoun-led sentences rewritten in 4 posts (`g_self_contained`); ARC blog post `seoTitle` set to NULL so it no longer duplicates `/arc-management` (`c_duplicate_titles`); two-link Sources lists on 7 articles (`a_external_sources`); the three merge-target guides rewritten. Old text for every change: `docs/SEO_AUDIT_CONTENT_DRAFTS.md` and `docs/SEO_MERGE_ROLLBACK.md`; merge plan in `docs/SEO_MERGE_PLAN.md`.
- **Still open:** a second real author or reviewer, original sources for the rest, hand edits to 10-20 articles, sentence length, question-style headings, extending the other thin pages.

## October 21, 2026 — HeyCatch analytics installed

- **HeyCatch SDK (`@heycatch/sdk`) added**, initialised in `src/instrumentation-client.ts` (autocapture of pageviews/clicks). Server events from the Stripe webhook: `book_sale_completed`, `bundle_sale_completed`, `course_sale_completed` (attributed to the selling author), `subscription_started`, `subscription_canceled`. `setIdentity` runs from the admin layout (skipped while impersonating); `resetIdentity` on every sign-out button.
- **CSP** now allows `https://in.heycatch.ai` in `script-src` and `connect-src`. Single-character paths (`/a`–`/z`, `/0`–`/9`) redirect to `/?utm_source=heycatch&utm_campaign=<char>` for HeyCatch channel attribution.
- HeyCatch init is not gated on the analytics consent banner (PostHog is). Check against the /gdpr and /us-privacy wording before promoting to prod.

## October 21, 2026 — Stripe payouts for authors in any Stripe country (direct to the author)

- **Authors now connect their own Stripe account (Standard) and sales are direct charges.** A Cyprus author could only pick the US: `/api/admin/stripe/connect` created every Express account with no `country`, so Stripe defaulted it to the US platform's country, and a US platform can't pay out cross-border to most countries. Authors now choose the country of their bank account (`stripe-country-select.tsx`, in Settings → Stripe Payouts and the Direct Sales "Connect Stripe" banner) and get a Standard account in that country, so AuthorLoft never holds their money and any country Stripe supports for businesses works. Stripe collects its own processing fee from the author's account and charges neither the platform nor the author a Connect fee for Standard accounts. The country can't be changed once the account exists, so the API refuses to create one without it.
- **Checkout** (`src/lib/stripe-connect.ts`, used by both session creators in `/api/checkout`): Standard authors get a direct charge (`stripeAccount` request option, optional `application_fee_amount` from `PLATFORM_FEE_PERCENT`); legacy Express authors keep destination charges. Automatic tax is only switched on when the author's own account has Stripe Tax active (checked per checkout) — otherwise Checkout would fail; authors without it collect no sales tax/VAT.
- **Webhook** accepts a second signing secret (`STRIPE_CONNECT_WEBHOOK_SECRET`, new **required** env var) for a Stripe endpoint set to "events on connected accounts", same URL. Events from an author's own account are only trusted to complete that author's own book/bundle/course order — they control that account, so they could otherwise forge e.g. a `plan_subscription` session.
- **DB:** `Author.stripeConnectType` (`"standard"`; null = legacy Express). Applied to Supabase before the push. At the time, 2 authors had a Stripe account and none had finished onboarding, so nobody is on the legacy flow in practice.
- An unfinished legacy Express account is deleted and replaced by a Standard one when the author picks their country. Also fixed: Stripe's `refresh_url` hit `/api/admin/stripe/connect` with GET, which only had POST (expired onboarding links dead-ended); added a GET that issues a fresh link.

- **Fee and plan copy made consistent: 0% platform fee on every plan, Free can sell eBooks.** Confirmed 0% is final (a possible future fee tier would apply to new subscribers only; founding and existing members would never be changed — see `docs/FEATURE_BACKLOG.md`). The admin Settings → Stripe Payouts card and the Direct Sales "Connect Stripe" banner and info panel said "10% platform fee" (4 strings) and now say AuthorLoft takes none and Stripe's processing fee applies. The landing-page FAQs and `comparison-data.tsx` claimed Free couldn't sell or list in the bookstore; both are wrong (`Plan.salesEnabled` and `bookstoreListingEnabled` are on for Free, eBook-only) and were corrected. "Typically 2.9% + 30¢" now says it is the US-card rate and varies by country. Features matrix (`feature-matrix.tsx` + `docs/FEATURE_MATRIX.md`) gained an "AuthorLoft platform fee on direct sales: 0%" row.
- **Live DB copy (applied directly via SQL, live immediately):** Help article `ha_stripe_fee` rewritten from "How does AuthorLoft's 10% platform fee work?" to "Does AuthorLoft take a fee on my book sales?" (it also sent Free authors to Admin → Sales, a Standard+ page); homepage FAQ "marketplace transaction fees" 2.9% + 30¢ wording; blog posts `how-to-price-your-ebook-direct-sales` and `why-authors-leaving-amazon-kdp-direct-sales` recomputed without a 10% fee ($4.55 per $4.99 sale after Stripe's US fee; +34% and +42% vs the Amazon figures in each post).

- **Tax wording for authors selling on their own Stripe account.** Checkout only calculates tax when the author has Stripe Tax active on their own account (`getConnectCheckoutConfig`), so authors without it collect no sales tax or VAT. Settings → Stripe Payouts (connected state and the "What you'll need" list) and the Direct Sales info panel now say the author is the seller of record, tax is added only if they turn on Stripe Tax, and they are responsible for taxes owed. Also applied directly via SQL (live immediately, `termsUpdatedAt` bumped): the Terms of Service now have "Payments and Fees" (no platform fee; readers pay the author's own Stripe account; the author is the seller of record) and "Taxes" (the author is responsible; tax is added only if Stripe Tax is active on their account) clauses inside "Digital Sales and Reader Transactions", and a new Help article `ha_stripe_tax` ("Who collects sales tax or VAT on my book sales?") in Payments & Stripe.

- **Open follow-ups (as of end of Oct 21):**
  - **Waiting on Maria (`maria-briahna`, Cyprus).** She has not yet redone Stripe onboarding; her record is still a legacy unfinished Express account and is replaced by a Standard (CY) account when she picks Cyprus in Settings. Her message with instructions was drafted. When she finishes, check: `stripeConnectType = standard`, `stripeConnectOnboarded = true`, country CY; then after her first real sale check the order reaches `COMPLETED` (Connect webhook) and the Vercel runtime logs. **The first live direct-charge sale on a Standard account is still unproven** (only the platform-account path was exercised: a 99¢ sale on `apbedford`).
  - **Staging is not a safe Stripe test environment.** Preview uses a live `STRIPE_SECRET_KEY` (`sk_live_`) and shares the production Supabase DB, so Stripe test cards/IBANs fail there (a Cyprus test IBAN was rejected by Stripe's live bank check). `tom-smith2` now has a stray unfinished live Standard account (no funds; Stripe doesn't let a platform delete live Standard accounts).
  - **Connect webhook secrets:** `STRIPE_CONNECT_WEBHOOK_SECRET` must come from a live-mode endpoint (events from connected accounts) matching each environment's URL; the Production value was set by Andy, the Preview value is unverified.
  - **Open decisions:** tiered fee idea is parked (0% is final; any future fee would be for new subscribers only; founding and existing members never changed). Terms-change notice on the platform is optional but consistent with the "Changes to Terms" clause.

---

## October 20, 2026 — SEO audit: authorship, titles, share cards (heycatch)

- **Named author on every article.** New `src/lib/platform-author.ts` + `/author/anthony-bedford` page (bio, links to his articles, guides and news, `ProfilePage`/`Person` JSON-LD; added to the sitemap route). Blog, news and guide JSON-LD `author` is now a `Person` with a `url` instead of an `Organization`; bylines link to the author page (`rel="author"`); guides gained a byline. DB: `PlatformPost.authorName` "AuthorLoft Team" / "The AuthorLoft Team" → "Anthony Bedford" on all 38 published posts (done via SQL, live immediately). Person `sameAs` is empty until his own profiles are confirmed.
- **Profiles + `/about`:** Instagram link fixed to `https://www.instagram.com/andybedford62/` and X added (`https://x.com/AndyBedford0406`) in Super Admin social links (DB, live immediately), so Organization `sameAs` now has LinkedIn company, Facebook, Instagram and X. Founder's personal LinkedIn (`/in/anthonybedford/`) is the `Person` `sameAs`. New `/about` page (founder's own quote from the Testimonial row, photo, LinkedIn, "what you can do today" list drawn from shipped features, `AboutPage` JSON-LD), linked in the marketing footer and the sitemap route. No "coming next" roadmap yet — that needs Andy's call on what to promise publicly. Measured TTFB on prod: ~0.7–1.5 s (audit had 6–9 s); pages are `no-store` / `X-Vercel-Cache: MISS`, so static/ISR caching of marketing pages is the next lever if it regresses.
- **Organization `sameAs`** now lists the company profiles saved under Super Admin → Social links (bare-root placeholders such as `https://www.instagram.com/` are skipped) instead of just the site itself.
- **Titles in the 30–60 character range.** Shortened the page-own title on `/`, `/features`, `/solutions`, `/pricing`, `/compare`, `/bookstore`, `/guides`, `/contact`, the 11 solution landing pages and the 4 `/compare/*` pages. New `src/lib/seo-title.ts` (`articleTitle`) strips an editor-typed " | AuthorLoft" / " | AuthorLoft Blog" (guides and posts were rendering the brand twice) and shortens over-long article titles at a colon or word break for `<title>` only; H1 and og:title keep the full title.
- **Heading levels (no skipped levels):** homepage "Built for every kind of creator" label is now an H2 above its H3 cards; `/pricing` plan names are H2 on the full page (H3 on the homepage, where an H2 precedes them); the newsletter box heading is H2 (fixes H1→H3 on `/news`); blog index cards and bookstore genre-page cards are H2 under the page H1 (`BookstoreGrid` `cardHeadingLevel`). Article bodies run through new `sanitizeArticle`, which demotes editor-typed `<h1>` to `<h2>` so each article has one H1. Note: demoted headings pick up `.rich-content h2` styling.
- **Meta descriptions 110–160 characters:** rewrote the over-length ones on `/`, `/features`, `/solutions`, `/compare`, `/for-musicians`, `/ai-tools-for-authors` and lengthened `/gdpr`. New `articleDescription` (`seo-title.ts`) picks, for blog/news/guides, the editor's description if it fits, else the excerpt, else the start of the body, cut at a sentence or word break. Of 88 posts and guides: 66 keep their own, 10 switch to the excerpt, 12 are clamped or taken from the body.
- **Share cards:** `og:image` fallback (`/og-home.png`) for articles without a cover image, and for `/gdpr`, `/dmca`, `/compare`, `/us-privacy` (new `layout.tsx`, since that page is a client component).

## October 20, 2026 — Audit quick wins: pricing cards, FAQ, mobile menu (heycatch)

- **Pricing card copy (DB, live immediately):** `Plan.description` now reads Free "Your first author site, free forever.", Standard "When you start selling direct.", Premium "For authors running a full backlist." `featuredLabel` cleared on Free ("Starter Package") and Premium ("Unlimited Features"); only Standard keeps "Most Popular". Free `featuresJson` gains "Direct digital sales (Stripe) - eBook" so the card matches the comparison table.
- **FAQ speed claim (DB):** `HomepageFaq` "go live in under five minutes" → "within 15 minutes", matching the hero and landing-page FAQ.
- **Mobile menu button** tap target 36px → 44px (`marketing-mobile-menu.tsx`).
- **Founder photo:** the "AB" initials circle in the homepage "From the founder" block is now a real photo (`public/AndyBedford-casual2.jpg`, via `next/image`, 52px avatar). Name, title and "See my site →" link unchanged.

## October 20, 2026 — Hero headline names the category (audit D1)

- **Homepage hero H1 fallback now names the category.** `rebrand-hero.tsx` fallback changed from "You made the work. They keep the fans. / Take it back." to "Sell your books direct. / Keep 100% and your reader list." (wording from the heycatch audit, D1 Positioning). Subhead untouched. The live headline is DB-backed (`PlatformSettings.heroHeadlineLine1/2`); that row was updated directly via SQL to the same wording, so it is live on production immediately.

## October 20, 2026 — Supabase Data API grants tightened (Oct 30 change)

- **anon is now read-only on every public table; new-table GRANT pattern updated.** Supabase stops auto-granting Data API access to new `public` tables on Oct 30, 2026. Live RLS audit found no exposure (RLS on everywhere, no anon write policies), so this was hardening: migration `20261020_tighten_data_api_grants` revokes anon INSERT/UPDATE/DELETE on all 84 tables (SELECT kept) and revokes anon/authenticated EXECUTE on `rls_auto_enable()`. `scripts/check-grants.mjs` now requires anon SELECT and full CRUD for authenticated/postgres/service_role. `CLAUDE.md` and the `prisma-migrate` skill give the new per-table GRANTs for migrations.

## October 8, 2026 — Supabase cached-egress reduction

- **Public cover images now go through `next/image`** instead of raw `<img>` pointing at Supabase. Supabase Usage showed Cached Egress at 7.85 / 5 GB (157%) on the Free plan, with the grace period ending Oct 9; 110 of 286 `book-covers` objects are over 1 MB (legacy originals, `no-cache`), and raw `<img>` made every page view download the full original from Supabase's CDN. Vercel's image optimizer now fetches each cover once and serves resized WebP from its own cache. Converted: `bookstore-book-card`, `bookstore-list-card`, `bookstore-course-card`, `bookstore-music-card`, `blog-index`, `news-list`, `author-site/bundles-grid`. New uploads were already resized (max 2000px WebP) with a 1-year cache, so those weren't the cause. Still raw (lower traffic): author-site nav logo, media-kit page, admin screens.

## October 7, 2026 — Social share image, blog internal linking, music play button label

- **Guide "Resources" lists on the top landing pages.** New async server component `GuideResources` (`src/components/marketing/guide-resources.tsx`) renders a "Guides on this topic" card of guide links (heading deliberately not "Resources", which is the downloads page; ends with a "Browse all guides" link to `/guides`, the nav's "Learn" item), resolving titles from the Guide table and silently skipping unpublished/missing slugs. `LandingPage` now uses it for `relatedGuideSlug` plus the new `relatedGuideSlugs?: string[]` field (`landing-page-data.tsx`); filled in for author-website-builder, sell-books-directly, book-marketing-platform, ai-tools-for-authors, author-media-kit and indie-author-bookstore (every page that already had `relatedGuideSlug` shows it first, now as a list instead of a single "Read our in-depth guide" link). `/solutions` gets the same list of 8 pillar guides. Removed the dead `what-is-an-author-affiliate-program` slug from `/author-affiliate-program` (no such guide exists). `/for-musicians` has no matching guides, so none. Prompted by PostHog showing no individual guide pages with 2+ visitors in the last period while landing pages were the most visited content pages.
- Dead-link cleanup from the GSC "Not found (404)" report (36 URLs: ~28 old `_next/static` chunks and two junk URLs are noise; 6 real). Content-only DB edits: removed the dead `/guides/publishing-your-site-connecting-domain` link from the homepage FAQ ("Can I use my own custom domain?"); removed/repointed dead `/guides/author-bio-examples` links in 4 guide bodies (`author-website-mistakes` now points to the author voice guide) and dropped dead slugs from `relatedSlugsJson`. `/news/whats-new-at-authorloft-september-2026` and `/bookstore/genre/technology` were not bugs (crawled before publish / genre with no listed books 404s by design). `/guides/email-automation-for-book-launches` has no source on our side.
- **Guide "Related Reading" now includes other guides.** `guides/[slug]/page.tsx` resolved `relatedSlugsJson` only against blog posts, so 32 guide-to-guide related links across ~24 guides never rendered. It now resolves both (blog posts and published guides, excluding the guide itself), in the editor's listed order, linking to `/blog/…` or `/guides/…`; heading renamed from "Related Articles". Pruned 16 dead entries (4 slugs that never existed) from 9 guides' related lists; the planned post ideas are logged in the backlog.

- Music lists: the player button now says **Play all** only when every track can play on the page. On a mixed list (YouTube/Spotify plus Suno or other link-outs) it reads **Play videos (N)** (all YouTube), **Play songs (N)** (all Spotify) or **Play tracks (N)** (both), with a tooltip explaining the rest open on their own site. Link-out tracks (Suno, Udio, other sites) also carry an always-visible "↗ Suno" pill on tracklist rows and an "Opens on Suno" line on grid cards, even when the track has a note (previously the hint disappeared whenever a note was set). N counts only the embeddable tracks the button actually plays. `music-track-list.tsx`.

- New optional **Social Share Image** on Admin → Branding → Profile (`Author.socialShareImageUrl`, nullable; column applied to the DB via migration `20261007_author_social_share_image`). Link previews (Open Graph + Twitter card) for author-site pages now use it, falling back to the Profile Photo when empty, via `authorShareImage()` in `src/lib/share-image.ts`. Applies to home/layout, About, Contact, Books list, Blog list and the cover-less fallbacks on book, course and music pages (items with their own cover still show it). The form notes Facebook's scrape cache and links the Sharing Debugger with the author's site address prefilled (`?q=`). `og:image` width/height tags deferred to the backlog. Prompted by a Facebook preview showing the profile headshot as a small thumbnail.

- Every blog post now ends with a "Related Articles" block of three crawlable links (same category first, topped up with the newest posts). Before this, blog posts linked to no other blog posts; only guides linked in. Prompted by GSC "Crawled - currently not indexed" on two posts (`5-metrics-every-author-should-track`, `how-much-cost-self-publish-book-2026`); both were verified indexable (200, `index,follow`, self-canonical, in sitemap), so the cause is low authority, not a bug. `/pricing/calculator` now links to the self-publishing cost post. Both posts were already linked from three guides each via `relatedSlugsJson`.

## October 5, 2026 — Move music tracks between albums/playlists

- New `/admin/music/organize` page (button "Organize tracks" on the Music list, shown with 2+ lists): every list as a card, drag a track onto another list or use its "Move to…" menu. Also a "Move to another list" select inside each saved track in the album editor (disabled while the form has unsaved changes). Backed by `POST /api/admin/music/move-tracks` — a move, not a copy; the track is appended to the end of the destination. Blocks when the destination is at the plan's per-list track cap (403); warns and asks before creating a duplicate song in the destination (409 → confirm). Plays/likes follow the song because they're keyed by author + track URL, not lesson id. No schema change.

## October 1, 2026 — Survey prize rules page, hourly social cron

- New public page `/research/state-of-indie-authors-2026/rules`: prize draw rules for the State of Indie Authors 2026 survey (entry Oct 5 – Nov 1, 3 winners, 1 year of Standard, draw Nov 30). Prize open to authors 18+ in any country except where prohibited by law (decision confirmed by Andy Oct 1). `noindex` and intentionally not in the sitemap.
- Super Admin → Social: connected platforms now show when the token expires ("Expires Nov 30, 2026 (60 days)", amber within 14 days, red once expired, "Expiry not recorded" when blank). The LinkedIn connect form has an optional expiry-date field; the date is entered by hand from the one LinkedIn shows when it issues the token, because the platform APIs we call don't report it. Reconnecting without a date clears any old expiry. Display only; nothing is blocked or emailed.
- Content correction: Amazon widened the KDP 70% royalty price band to $2.99–$12.99 (effective July 7, 2026). Updated the two blog articles that stated $2.99–$9.99 (`how-to-price-your-ebook-direct-sales`, `self-publishing-vs-amazon-kdp`) directly in the database; no code change. The Social page no longer shows "Expiry not recorded" for platforms whose tokens do not expire (only LinkedIn).
- Fixed the Super Admin post edit form showing a scheduled post's UTC clock time as local time. Re-saving an unchanged scheduled post would have shifted it by the viewer's UTC offset (6 hours for Central). The form now converts UTC to local on load (`social-post-form.tsx`).
- Scheduled social posts now publish hourly (`5 * * * *` in `vercel.json`) instead of once a day at 09:00 UTC; the post form hint was updated to match.
- Super Admin → Social: Facebook connected (Page token, never expires). New Post no longer preselects Instagram; the Instagram chip stays disabled until a JPG image is attached, and removing the image deselects it. Instagram now rejects non-JPEG images with a clear message, and the connect test rejects an ID that returns no username (a Facebook Page ID answers the call but is not an Instagram account). Facebook/Instagram Graph calls bumped v19.0 → v25.0. Both platforms are connected (Page token from the AuthorLoft Social Meta app, Development mode, no App Review needed) and verified with real test posts: Facebook text-only, Instagram with a JPG (`@authorloft_andy`). The optional token-expiry date field and amber/red reminder on the Social cards now also cover Facebook and Instagram (the extended Page token expires Nov 30 2026, same day as LinkedIn).

## September 29, 2026 — Legal-risk quick fixes

- Removed the leftover `fonts.gstatic.com` preconnect from `src/app/layout.tsx` (fonts are fully self-hosted).
- Plan subscription checkout now shows auto-renewal terms beside the Subscribe button (Stripe `custom_text.submit`).
- Platform email footer (`wrapHtml`) now includes the postal address (CAN-SPAM).
- Google tag Consent Mode default added in `src/app/layout.tsx` (all denied until the visitor accepts the banner; analytics granted for returning accepted visitors).
- Privacy Policy rewritten (default in `legal-defaults.ts`): operator identified, author-vs-reader data roles, cookies/analytics/consent detail, Sentry masked error replay, AI (Gemini) disclosure, processor list, retention aligned to the Terms archive policy, 18+/under-13, privacy@authorloft.com contact. `/gdpr` and `/us-privacy` updated to match (retention conflict fixed, processors added, contact email now privacy@authorloft.com).
- **Plan-downgrade grace period (built, not yet on prod):** cancelling or downgrading no longer leaves over-limit content live forever. `src/lib/plan-downgrade.ts` gives authors 30 days (emails at start, ~day 14, ~day 27, and when applied, plus a dashboard notice), then auto-**unpublishes** — never deletes — anything beyond the new plan's limits (books, courses, music lists, blog posts, flip books; first N in list order, newest for posts). Hidden items carry `hiddenByPlanAt` and are restored automatically on upgrade, up to the new limits. A custom domain the plan no longer includes redirects (307) to the free subdomain after the grace period and resumes on resubscribe. Runs from the daily `/api/cron/plan-grace` cron (supports `?dryRun=1`) and immediately from the Stripe webhook on cancel/downgrade/upgrade. Additive migration `20260929_plan_downgrade_grace` (nullable columns only) already applied to Supabase; 21 unit tests. Verified against live data first: none of the 13 authors were over a limit, so rollout hides nothing.
- **Refund / cancellation / retention wording aligned everywhere:** one policy — 30-day money-back guarantee on the first paid payment (monthly or annual), refund moves the account to Free (nothing deleted), non-refundable after 30 days including annual, cancel anytime → Free plan at period end with the site staying live, 30-day grace then hide-not-delete for over-limit content. Updated: default Terms (new "Cancellation, Downgrades and Plan Limits" section replaces the unbuilt archive/restore promise; Termination), default Privacy retention, `/gdpr` and `/us-privacy` retention, homepage + pricing footers, pricing FAQ (also fixed "switch plans" and "exceed limits" answers that contradicted the product), and the Stripe checkout note (now includes the refund / annual no-refund line). Live Terms, Privacy and the homepage FAQ are DB content and are pasted by Andy (paste-ready files provided).
- Signup already had an 18+ confirmation.
- DMCA: designated agent registered with the U.S. Copyright Office (DMCA-1081407, Anthony P Bedford LLC, dmca@authorloft.com). New `/dmca` Copyright & DMCA Policy page (takedown notice, counter-notice, repeat infringers, agent details) linked from the marketing footer and author-site footers; added to sitemap, robots and llms-full. Default Terms rewritten (operator identified as Anthony P Bedford LLC, 18+, renewal wording, IP warranty, DMCA, newsletter compliance, Alabama governing law and Shelby County venue; unenforced "annual subscribers must acknowledge" sentence dropped). Live Terms come from `PlatformSettings.termsContent` and are pasted into the Super Admin legal editor separately.

## September 28, 2026 — Music achievement badges

- **Musicians can now earn achievement badges.** Before this they could only earn the newsletter
  badges, because the "Educator" course count leaves out `kind: MUSIC`. Two new metrics in
  `src/lib/badges.ts`: `musicLists` (published music lists) and `musicTracks` (tracks across
  published lists). Four `BadgeDefinition` rows were added directly in the DB, like the existing badges:
  First Release (1 list), Growing Discography (5), Ten Tracks (10 tracks), Deep Catalog (50). All are
  editable in Super Admin → Badges. The icons (Disc3, ListMusic, Music, AudioLines) were added to
  both the admin and public icon maps.

## September 29, 2026 — Music play counts & likes; live Privacy page fix

- **Music listens badges.** New `musicListeners` badge metric — the sum of `MusicTrackStat.listeners`
  (one per person per day, the public figure; raw clicks can be inflated by refreshing). Three
  `BadgeDefinition` rows inserted directly in the DB: Tuned In (50), Crowd Favorite (500), Chart
  Climber (5,000). Icons Headphones / Radio / Flame added to both icon maps.

- **Music play counts.** Every play on a public music page is logged — pressing play on an embedded
  track (including Play all, Next/Previous and auto-advance) or opening a Suno/Spotify/other link-out
  track. The admin music editor shows a Plays / Listeners / Likes / Dislikes summary and per-track
  numbers; the public page shows a track's listener count ("1.2K plays") once it reaches 10. Plays =
  every click; listeners = one per person per day, identified only by a daily-salted hash of IP + user
  agent (no cookie). The musician's own plays and votes while signed in, super admins' and bots'
  aren't counted; signed in as the musician, the page says so and the like/dislike buttons are disabled.
  (Owner check compares `token.id`, not `token.sub` — `sub` is the Google account id for Google sign-ins.)
- **Likes / dislikes** on every track row and card. The like count is public; dislikes are shown only
  to the musician. One vote per browser per song (random id in localStorage, hashed server-side),
  toggle or switch any time.
- Stats are keyed by the song (`authorId` + `trackStatKey(url)`), **not** `CourseLesson.id` — the music
  save replaces every track row, so row ids don't survive an edit. Same song on two lists shares one
  count. New tables `MusicPlay`, `MusicTrackStat`, `MusicTrackReaction`
  (`prisma/migrations/20260929_music_plays_reactions`). Privacy policy default gained a paragraph
  describing it.
- **Fixed: www.authorloft.com/privacy was showing the Terms of Service.** The saved Privacy text had been
  overwritten with the Terms at 11:18 CDT, and the 11:26 production build baked it into the prerendered
  page. Cleared the saved copy so the page falls back to the rewritten default, and the Super Admin
  legal save now revalidates `/privacy` and `/terms` — before this, legal edits only reached the live
  site on the next deploy.

## September 26, 2026 — Author-site analytics capture fixed

- **Admin → Analytics showed no data** for every author (and super admins impersonating them)
  since Sep 10. The PostHog `/ingest` reverse proxy was being caught by `proxy.ts` on author
  subdomains/custom domains and rewritten to `/<slug>/ingest/...`, so every pageview 404'd and
  only platform-domain events reached PostHog. `/ingest/` is now excluded from the middleware
  matcher (also skips author-site rate limiting and the maintenance check for event calls).
  Events lost Sep 10–26 can't be recovered.
- **Analytics host filter** now matches exact hosts on `NEXT_PUBLIC_PLATFORM_DOMAIN`
  (`src/lib/analytics-hosts.ts`). The old hard-coded `LIKE '%slug.authorloft.com%'` never
  matched staging (`<slug>.staging.authorloft.com`) and credited author "bob" with
  "jimbob"'s traffic. Custom domains match with and without `www.`. (A temporary super-admin
  `?debug=hosts` diagnostic was used to confirm prod, then removed.)
- **Consent banner** now records the page the visitor clicks Accept on — previously tracking
  only started from the next navigation, so every first page view was lost.
- **Self-hosted fonts** — Inter and Playfair Display now come from `@fontsource-variable`
  (same files and unicode-range subsets Google serves) instead of `next/font/google`, which
  downloaded them from Google on every build; a failed download broke a prod build today.
  The CSS vars stay scoped to `<body>` exactly as next/font had them, so no visual change.

## September 25, 2026 — `/for-musicians` promo landing page

- **Follow-up:** Andy's studio/laptop hero banner (anchored `right 70%`); `MarketingPageHeader`
  gained `backgroundPosition` + an unused-for-now `backgroundVideo` (muted loop, poster = image).
- **Music plans section** on the page: Free/Standard/Premium cards read live `Plan` rows (lists,
  tracks, Social Promote monthly cap, domain, analytics), so prices/limits can't drift from /pricing.
  Checking the DB showed tracks-per-list is really 20/75/500 (docs said 15/50/unlimited) and music
  genre themes are open to FREE music publishers — FAQ copy and FEATURE_MATRIX.md corrected.
- `/pricing` title/subtitle now creator-neutral ("Free for Authors, Musicians & Course Creators").
- **Social Images uploads now actually apply** to all 13 solution pages and `/news`. Those pages
  hard-coded `og-home.png` (or no image), so 7 uploads made in Super Admin → Platform Settings →
  Social Images had never shown on shares. One `landingPageMetadata()` helper replaces 13 copies.
  `/for-musicians` falls back to a 1200×630 crop of its banner instead of the book-focused default.
- `/for-musicians`: nav "Pricing" (desktop + mobile) jumps to its own plan cards; no links to the
  book-focused /pricing remain on the page (CTA button hidden via `hideCtaPricingLink`).

- New solution page at `/for-musicians` for pointing music creators at AuthorLoft: one home for
  every release (links from YouTube, Spotify, Suno, Udio, Donna, or any shareable link), the
  docked player, share kit + Social Promote, and fan-list ownership, with FAQs and a musician-specific CTA.
- New "For Musicians" group in the Solutions nav (desktop, mobile, homepage hero) links straight to
  the page (`SolutionCategory.href`); "Browse all N" and the /solutions hub copy now count pages
  instead of hard-coding 12. Homepage "Musicians" card gets a "Learn more →" link.
- Landing template gained optional `ctaTitle` / `ctaSubtitle`; the other 12 pages are unchanged.
  Sitemap and /features pick it up automatically from `LANDING_PAGES`.

## September 24, 2026 — Book editor: collapsible cards + pinned save bar

Measured every tab on Night Dive: only Details (3.2 screens) and Organisation (2.6) were
long — and they're the only tabs with a Save button (the rest save as you go).

- **Details:** Import by ISBN (collapsed on existing books), Book details, Cover & identifiers.
- **Organisation:** Series & genres, Formats & prices, Visibility & publishing, then the
  Launch Toolkit (open only while something's missing) and Share this book (collapsed).
  Every card shows a one-line summary while closed (e.g. "Ebook $6.99 · Paperback $14.99").
- **Pinned Save bar** on both tabs with **Unsaved changes** — now a snapshot comparison, so
  rich-text, toggles and chips count (the old form `onChange` only saw plain inputs). A
  validation error re-opens Book details. `ShareKit` gained a `bare` mode.
- The collapsible card is now shared: `components/admin/collapsible-card.tsx`, used by the
  book and course editors.

## September 24, 2026 — Course editor: collapsible sections + a save bar that actually sticks

- **Music editor gets the same pinned save bar** with an **Unsaved changes** dot (compares what a
  save would send; background thumbnail/embed resolution is ignored; the baseline resets when a
  save succeeds with warnings and the editor stays open). Delete moves to the right of the bar.

- **Admin sticky elements were silently broken.** `<main>` in `admin-shell.tsx` had
  `overflow-y-auto` but no fixed height, so the window scrolled and `<main>` became a
  scroll box that never scrolled — every `sticky` inside it (the course editor's Save bar,
  the book editor's "Editing book" header) sat inert. A 10-module course measured
  11,823px with Save at the very bottom. Now `overflow-x-clip` (still trims wide content,
  isn't a scroll container).
- **Course editor collapses like the music track list.** Sections: Course details
  (open), Curriculum (open), Workbook and Visibility & publishing (collapsed on edit,
  one-line summaries). On existing courses, modules and lessons start collapsed —
  lessons as one-line rows (title, video/text/file icons, preview eye) that open to the
  full editor. Expand all / Collapse all; new modules and lessons open automatically.
- Save bar shows **Unsaved changes** when anything differs from how the course loaded.

## September 24, 2026 — Book page: two-column layout + separate ASIN

Andy didn't like the full-width sections (below) and sketched a two-column version.

- **Two columns all the way down.** Left: cover, preview images, then the Book details
  card and the excerpt / "Listen to a clip" cards, stacked under the cover. Right: title,
  share, description, format cards, buy panel, then About this book and Reviews, divided
  by hairlines with one smaller heading style. "More by {author}" stays full width
  below. Phones: cover → title & buy → About → details & previews → Reviews → More by.
- **ASIN is its own field** (`Book.asin`, migration `20260924_book_asin`): editor shows
  ISBN (print) | ASIN (Amazon / Kindle) | Page Count; the details card shows each on its
  own row. Two ASINs that had been typed into ISBN were moved over, and pasted
  invisible direction marks / spaces were stripped from ISBNs. Both fields are cleaned
  on save (`cleanIdentifier` in `lib/book-identifiers.ts`, tested).

## September 24, 2026 — Book page lower half redesign

Below the hero, the book page was one narrow column of mismatched headings, an
always-open rating form, and the book facts buried at the very bottom on phones.
Now full-width sections with one heading style:

- **About this book** — overview (6 lines, "Read more" only when it's cut off) beside
  a **Book details** card (series, genre, published, pages, ISBN/ASIN). Replaces the
  under-cover meta, the floating genre chips and the mobile-only meta block.
- **Try before you buy** — excerpt and audio preview as side-by-side cards.
- **Reviews** — rating summary, review cards (2-up on desktop), and a **Write a
  review** button opening the form in a pop-up (bottom sheet on phones). No reviews →
  a "Be the first to rate it" empty state instead of a bare form. New
  `components/author-site/book-reviews.tsx`; `BookFeedbackForm` restyled as a stacked form.
- **More by {author}** — up to 4 of the author's other books (same series first, then
  featured) with "From" prices, replacing the bottom "Back to all books" button.

## September 24, 2026 — Format-first book page (price per format)

Designed from an approved mockup (Anthony Bedford's *Night Dive*).

- **Format cards replace the single price.** One card per format the book comes in
  (Ebook / Paperback / Hardcover / Audiobook) with its price; picking one updates a
  buy panel: buy direct first, then only the stores that sell that format. Phones get
  a sideways-scrolling card row and a sticky price + buy bar while the panel is off
  screen. Books with no formats and no direct items keep the old button row; the
  single "Display Price" still shows when no format has a price.
- **Prices are per format, never per retailer** (retailer prices drift; Amazon's
  affiliate terms restrict showing prices not fetched from their API). New optional
  list price per ticked format on the book editor (`Book.formatPrices`); a direct-sale
  item's price overrides it on its card. JSON-LD emits one Offer per priced format.
- **Stores per format.** Buy Links get a "Sells" picker (`BookRetailerLink.formats`,
  empty = all formats, so existing links are unchanged). Etsy added as a retailer.
  Goodreads moves out of the buy buttons to a "Reviews on Goodreads" link by the title.
- Logic in `src/lib/book-formats.ts` (`buildFormatOptions`), unit-tested; UI in
  `components/author-site/book-format-buy.tsx`. Migration `20260924_book_format_prices`
  (additive). Also: course editor Price and Published date now side by side.
- **One price per format, no separate Display Price.** A format's price is treated as
  the same at every store (no "list price / stores may charge less" hedging). The
  editor's Display Price field is gone: `Book.priceCents` is now derived on save as the
  lowest format or paid direct-sale price (`syncBookPrice` in `lib/book-price.ts`, run by
  the book and direct-sale routes), so book cards, series pages and the Bookstore keep
  working. Books not yet re-saved keep their old single price. Cards say "From $x" when
  a book's prices differ (`listingPrice` / `hasPriceRange`).

## September 24, 2026 — Published dates on courses and music

- **Courses get a Published date.** Optional date on the course editor (new courses
  pre-fill today; existing ones stay blank), reusing `Course.releaseDate` — the column
  music already had, so no migration. Shown under the title on `/courses/[slug]` as
  "Published September 24, 2026" and passed to Social Promote course posts.
- **Music shows the full release date.** Hero reads "Album · 10 tracks · Released
  September 24, 2026" from `sm` up; phones keep just the year. Books unchanged (already
  show the full date).
- `formatReleaseDate()` in `lib/music-share.ts` formats date-only columns in UTC so a
  date never slips a day in a US-timezone server/browser (unit test passes
  under `TZ=America/Los_Angeles`).

## September 24, 2026 — One share-and-promote layer for Books, Courses and Music

The music sharing overhaul, generalised so books and courses get the same tools.

- **Public share bar on book and course pages.** `MusicShareBar` became
  `components/author-site/share-bar.tsx` (`ShareBar`): device share sheet, Copy link,
  Facebook/X/Threads/WhatsApp/Reddit/Email, all UTM-tagged. New **QR code** button
  opens a popover (tagged `utm_source=qr`); it replaces the book page's permanent
  sidebar/mobile QR block (`book-qr-code-public.tsx` deleted), so all three page types
  share one pattern.
- **Admin share kit for books and courses.** `MusicShareKit` became
  `components/admin/share-kit.tsx` (`ShareKit`, `kind` = book/course/music): live
  link, post buttons, tracked links, caption, QR download, "Write a post with AI".
  Book editor: on the Organisation tab under the Launch Toolkit, replacing the
  Details-tab QR card; the Toolkit's duplicate "Social Announcement" caption was
  removed. Course editor: above the form, same as music.
- **Copy link / View live on list rows** for published Books and Courses —
  shared `ShareRowActions`, also now used by the Music list.
- **Social Promote covers courses.** "Your courses" option (shown only with a
  published course); prompt gets title, description, price, modules, lesson and
  free-preview counts plus a platform-tagged `/courses/slug` link; `{{course.*}}`
  tokens. Editors deep-link with `?book=` / `?course=` / `?music=` preselected.
  7 course promo types added (course-specific rather than reusing book types, whose
  templates hard-code `{{book.title}}` and would render blank for a course).
  Removed a dead `canGenerate` in the panel that had no music branch.
- Share helpers moved to `lib/share.ts` (re-exported from `music-share.ts`).

## September 24, 2026 — Traffic Sources reads share tags + cover URL check

- **Traffic Sources credits the network.** `/api/admin/analytics` now groups by the
  link's `utm_source` (read from `$current_url`) before `$referring_domain`, so tagged
  share links from Instagram/TikTok (in-app browsers send no referrer) no longer land
  under "Direct". Tags get friendly labels via `src/lib/traffic-source.ts`
  (`share-sheet` + `copy-link` merge into "Shared link", `qr` → "QR code").
- **Cover addresses are checked on save.** New `src/lib/cover-url-check.ts` fetches
  an outside cover URL and refuses the save when it's a web page or "not found"
  (book + course create/edit; edits only check a *changed* cover). Timeouts, 403s
  and 5xx are inconclusive and allowed; our own Supabase storage is skipped; private
  hosts are refused, including via redirects. Book CSV import checks each distinct
  cover (8 at a time, 20s budget) and imports bad-cover rows without a cover, listed
  in the import warnings. Verified live: an `amazon.com/dp/…` page returns
  `text/html` and is caught; a real `m.media-amazon.com` image passes.

## September 24, 2026 — Course link previews + admin images vs CSP

Carrying two music-side fixes over to books and courses.

- **Course link previews.** `/courses/[slug]` had no Twitter/X card (X showed
  a bare text link) and no image at all for a coverless course. Now matches
  the music page: `summary_large_image` card, `og:url`/`siteName`, title
  "Course — a course by Author", image falls back cover → first lesson
  artwork → author photo (real images only). Book pages get the same
  author-photo fallback when a book has no cover.
- **Admin images blocked by CSP `img-src`.** Confirmed on prod: a raw `<img>`
  at a host CSP doesn't list (e.g. `m.media-amazon.com`) is blocked, while the
  same URL via `/_next/image` loads. That hit the book form's cover preview and
  ISBN-lookup cover (Google Books), the CSV import wizard, pasted cover/logo
  URLs, and more. New `cspSafeImageSrc()` (`src/lib/csp-safe-image.ts`) routes
  non-allowed hosts through `/_next/image` and leaves Supabase uploads,
  `blob:`/`data:` previews and site paths alone; applied to all 29 dynamic
  admin/super-admin `<img>` tags (21 files). No CSP change.
  `src/__tests__/csp-safe-image.test.ts` includes a guard that fails on any new
  raw dynamic admin `<img src>` (mutation-checked).
- **Found, not fixed (data):** 3 published books by `jordana-faye` store an
  Amazon *product page* (`amazon.com/dp/…`) as the cover URL, so their covers
  are broken on the public site too (`/_next/image` → 400). Likely a CSV import
  mapping the buy link into the cover column. Left for the author/owner.

## September 24, 2026 — Content-aware nav (Books / Courses / Music)

Author sites no longer link to empty sections. The Books, Courses and Music
menu links now need **plan allows it (Courses/Music) AND the toggle is on AND
at least one item is published** — one rule (`contentLinkState` in
`src/lib/site-pages.ts`) shared by the public header, the footer, the
dashboard's "Your Site Pages" card and the admin hidden-page banner.

- The header and footer each had their own copy of the link rules and had
  drifted: the header skipped the plan check on Courses, the footer skipped it
  on Courses *and* Music. Both now render a list the layout builds once with
  `getPublicNavLinks()`; their private builders are gone.
- `getAuthorContentPresence()` is wrapped in React `cache()`, so the layout
  (menu), homepage (hero focus) and music-palette check share one set of
  counts per request.
- Admin: `getNavPageVisibility` gains `emptyBlocked`; the banner on the
  Books/Courses/Music screens says the link will appear once something is
  published (not "switch it on" when it already is), and the Navigation Menu
  toggles show "Hidden until you publish …" with an amber dot.
- Out of scope, unchanged: Specials / Flip Books / News, homepage sections,
  and `/courses` / `/music` routes (a bookmarked link still resolves).
- Impact at ship time: 1 of 12 active sites loses a Music link that pointed at
  an empty page.
- Tests: `nav-page-visibility.test.ts` (142 cases) covers the content rule, the
  two drift regressions, and public-menu ↔ admin agreement across plan/toggle/
  content combinations; mutation-checked (removing the content check fails 3).
  `plan-gate-selects.test.ts` now checks the Music gate by behaviour instead of
  matching source text. Also fixed `author-site-canonicals` — the phase-1 music
  page used `alternates: { canonical }` shorthand the test's pattern didn't
  match (the canonical itself was always correct).

## September 24, 2026 — Vercel Web Analytics

Added `@vercel/analytics` (2.0.1) and `<Analytics />` in the root layout
(`src/app/layout.tsx`), so it covers the marketing site, every author site and
admin. Cookieless and served from `/_vercel/insights/*` on our own origin, so
no CSP change and no consent gate; PostHog is unchanged and still the primary
product analytics. Needs Web Analytics enabled in the Vercel project's
Analytics tab to record anything.

Also removed the `swapad.net` Swapboard embed script from the root layout — it
was blocked by CSP `script-src` on every page, so it had never actually loaded.

## September 24, 2026 — Music sharing + release type

Phase 1 of the music UX review. Musicians can now push a list or a single song
out to social from both sides:

- **Release type** — new nullable `Course.releaseType` (`MusicReleaseType`
  enum: PLAYLIST/ALBUM/EP/SINGLE; null reads as Playlist, COURSE rows leave it
  null). Segmented picker in the music editor; shown in the public hero
  ("Album · 10 tracks"), on `/music` cards and the admin list, and in link
  previews. Migration `20260924_music_release_type`.
- **Public share bar** under the hero on `/music/[slug]`: Share (native phone
  share sheet — the only web route into TikTok/Instagram), Copy link, Facebook,
  X, Threads, WhatsApp, Reddit, Email. Every link carries `utm_source` per
  network so PostHog attributes the visit.
- **Per-song links** — `?track=<title-slug>` (falls back to position for
  repeated titles; lesson ids aren't usable because saving recreates every
  track row). Opens/scrolls to the song on load, each track card and the Now
  Playing panel get a Share button, and opening a track updates the address
  bar. Metadata previews a `?track=` link as that song with its own artwork.
- **Link previews fixed** — music pages had no Twitter/X card and no image when
  a list had no cover (page-level openGraph replaces the layout's). Now falls
  back cover → first track artwork → artist photo; real images only.
- **Admin share kit** on the music editor: live URL + Copy + View live,
  one-click post (Facebook/X/Threads/LinkedIn), per-network tracked links
  (Instagram, TikTok, Facebook, X, YouTube, newsletter), a suggested caption,
  and a QR code (reuses `BookQRCode`, now with an optional `blurb`). Admin
  Music list rows get Copy link / View live for published lists.
- Shared logic in `src/lib/music-share.ts`, covered by
  `src/__tests__/music-share.test.ts`.

**Phase 2, same day — music track editor.** The editor's track list was one
input stack per track (≈150 fields at 50 tracks). Tracks are now compact rows
— number, artwork (saved thumbnail, or derived from a YouTube link as you
type), title, provider/"plays inline" badge, note indicator — that expand to
edit. Drag-and-drop reorder from a grip handle (armed only from the handle, so
text selection in an open row never starts a drag); ▲/▼ kept as arrow buttons
for keyboard users and on phones, where HTML5 drag doesn't work. Expand all /
Collapse all, new tracks open straight into editing, and removing a filled-in
track now asks first. Client-only `uid` keys (stripped from the save payload).
Fast-follow: admin thumbnails were blocked by CSP `img-src` (raw `<img>` to
i.ytimg.com) — switched to `next/image` so they go via `/_next/image`.

**Phase 3, same day — public music player.**
- **Now Playing dock** replaces the full-width inline card that reflowed the
  grid: pinned bottom-left on desktop (bottom-right belongs to the cookie
  consent card, z-40 — the dock is z-30 so consent stays on top on phones),
  full-width bottom sheet on phones. Prev/Next, minimize (iframe stays mounted
  so music keeps playing), Share, open-on-provider, and the track's rich note.
- **Play all + auto-advance.** YouTube embeds get `enablejsapi=1`; the page
  subscribes over `postMessage` (no script, so no CSP change) and moves to the
  next embeddable track on state 0. Spotify can't report "ended" without
  loading their iframe-API script, so it advances only via Next. Link-only
  tracks (Suno etc.) are skipped by the queue.
- **Numbered tracklist layout** for Album/EP/Single (playing bars, hover play
  icon); Playlists keep the artwork grid.
- **"Listen on" links** (Spotify, Apple Music, Bandcamp, YouTube Music,
  SoundCloud, Amazon, Tidal, Deezer, Suno; unknown hosts show their domain) and
  an optional **release date** (year shown in the hero). New nullable
  `Course.releaseDate` (DATE) + `Course.listenLinks` (JSONB string[]),
  migration `20260924_music_release_date_listen_links`; editor fields next to
  Release Type.
- Deep-link scroll now uses setTimeout instead of rAF (rAF never fires in a
  background tab, e.g. a ctrl-clicked shared link).
- Fast-follow: hero description rendered twice on phones (`line-clamp-2` sets
  its own `display`, beating `hidden` on the same element); wrapper fix.

**Phase 4, same day — Social Promote for music.** New `music` context type
end to end (`generate.ts`, `prompt-assembly.ts`, author-context loader, both
generate routes, Super Admin promo-type context options). The prompt gets the
release title, type/year, description, up to 20 track titles and a
platform-tagged link (`utm_source=<platform slug>`) inside `<author_data>`;
new tokens `{{music.title}}`, `{{music.type}}`, `{{music.description}}`,
`{{music.url}}`. Published lists only (the post links to the public page).
Four music promo types seeded as data (migration
`20260924_social_promote_music_types`, `ON CONFLICT DO NOTHING`): New Music
Release, Track Spotlight, Behind the Music, Ask Listeners — each says "link in
bio" instead of pasting the URL on Instagram/TikTok. The "Your music" option
only appears for authors with published music. The music editor's share kit
gets a "Write a post with AI" link (`/admin/promote?music=<id>`) that
preselects the release. Covered by `src/__tests__/social-promote-music-prompt.test.ts`.

Fast-follow: first staging test failed twice with Gemini **503 "model is
currently experiencing high demand"** (Google-side, not our code). Social
Promote generation now retries transient 503/429s — the configured model once
more after 1.5s, then `gemini-2.5-flash` (separate capacity) — all inside the
existing `timeoutMs` budget, logs/prices the model that actually answered, and
tells the author the AI service is busy instead of a generic failure. Covered
by `src/__tests__/social-promote-retry.test.ts`.

## September 23, 2026 — Music Genre Palettes unlocked for FREE-tier musicians

A content-specific perk, not a plan change: a FREE author who publishes music
(at least one published MUSIC-kind list) can now pick any Music Genre Palette
in Admin → Appearance, same as Standard+. The book Genre & Style Palettes
section stays Standard+ only for everyone — this only opens the separate
Music Genre Palettes section, and only for authors who actually use the Music
feature. New `getAuthorQualifiesForMusicPalette()` in `src/lib/author-queries.ts`
feeds an extended `isThemeAllowed(themeId, planTier, { hasMusicContent })` in
`src/lib/themes.ts` (old two-arg call sites keep their exact previous
behavior — the flag is opt-in). Threaded through every place a stored theme
gets re-validated, not just the picker UI, so the unlock actually sticks:
public site rendering (`getAuthorByDomain`, `[domain]/layout.tsx`), the save
endpoint (`api/admin/appearance`), trial expiry (`cron/expire-trials`), and
Stripe plan-downgrade reverts (`api/stripe/webhook`) — otherwise a musician
could save a palette in the UI and have it silently reverted by an unrelated
background job that didn't know about the content-based exception.

Deliberately did *not* build the general "Super Admin assigns any palette to
any plan" system discussed alongside this — that's a separate, larger project
(schema change + Plan editor UI) tracked for later; this is the narrow fix for
today's mismatch (FREE plans already have `musicEnabled: true` but no
matching palette access).

## September 23, 2026 — Music tab on the AuthorLoft Bookstore

Phase 1 of extending the Bookstore beyond books (the full "Discover" rebrand —
media-neutral hero image, stat bar, copy — is scoped separately): musicians can
now list an album/playlist in the public Bookstore at `/bookstore` the same way
authors and course creators already could. `getBookstoreMusic()` in
`src/lib/bookstore.ts` mirrors the existing `getBookstoreCourses()`, filtered to
`Course.kind: "MUSIC"`; `BookstoreCatalogTabs` gained a third Music tab
(`bookstore-music-card.tsx` / `bookstore-music-grid.tsx`) alongside Books and
Courses. Music lists have no price (they're link-out only, same as everywhere
else in the app) and no category taxonomy, so unlike Courses the Music tab has
no filter facet — just the grid. `listInBookstore` was already a field on the
shared Course model (present for both kinds), but the admin Music form had no
UI for it — `MusicListForm` now has the same "List in AuthorLoft Bookstore"
toggle `CourseForm` has (edit mode only, STANDARD+ gated, same per-plan
`bookstoreListingLimit` counted independently per content kind), and the Music
admin list page shows the same purple "Bookstore" badge Courses shows.

## September 23, 2026 — Content-aware creator badging on About page; Specials nav defaults off

The About page "Credentials" line and page-banner title used to say "Author"
for every subscriber regardless of what they actually publish. Now derived
from published content type: an author with only books still reads "Author",
but courses and/or music content earns "Course Creator" / "Music Creator"
badges (combined when an author publishes more than one type), each paired
with its own count ("4 Books Published", "2 Courses", "1 Playlist"). Page
banner title switches to "About the Creator" whenever course or music content
is present. Reuses the `Course.kind` (COURSE/MUSIC) split already built for
Hero Focus (`getAuthorContentCounts` in `src/lib/author-queries.ts`). A
manual credentials override in branding still takes precedence, unchanged.

Also: `navShowSpecials` defaulted to `true` in the schema — the only nav
toggle for an opt-in content type (Bundles/Courses/Music/Media Kit all
default `false`) still defaulting on. New subscribers now start with the
Specials page hidden from their site nav until they opt in; existing
authors' current toggle state is untouched.

## September 23, 2026 — Removed the misleading Play button on the music-page hero

Reported as: the cover image at the top of a playlist page has a Play button that "isn't linked to a music link." Root cause: `MusicTrackList`'s hero Play button (`src/components/author-site/music-track-list.tsx`) only set React state to open the first embeddable track's player — that track's card can sit anywhere in the grid below the hero, and nothing scrolled the page there, so the click appeared to do nothing. Reproduced on both a YouTube-only playlist and a Spotify playlist. First fix attempt scrolled the page to the opened player on click, which worked, but on review a Play icon that jumps to and opens a track (which for YouTube then still needs a second click inside the embed to actually play) misrepresents what the button does regardless of whether it scrolls. Each track card below already has its own accurate Play/external-link affordance, so the hero button added confusion without adding capability — removed entirely rather than relabeled.

## September 23, 2026 — Recognize Udio and Donna as named music providers

`resolveTrackLink()` (`src/lib/music-links.ts`) previously fell back to a
generic "the artist's page" label for any host it didn't explicitly know,
which caught Udio (`udio.com`) and Donna (`musicdonna.com`) links pasted into
a music list. Both are now recognized by name and labeled "Udio" / "Donna" in
track cards (admin list editor, paste panel, and the public music page).
Both stay link-out (`mode: "link"`), same as Suno — neither has a confirmed
public embed format, and guessing one wrong reproduces the exact blank-iframe
failure the Spotify CSP bug above caused. Image thumbnail and text link
already share one click target per track card, so once a host resolves,
navigation for both is automatically consistent — no separate fix needed
there. No admin UI changes required: `providerLabel()` is called generically
everywhere it's used.

## September 23, 2026 — Fixed Spotify tracks silently failing to play on music pages

`src/lib/music-links.ts` has treated Spotify links as embeddable since the music
feature shipped, but the CSP `frame-src` directive in `next.config.ts` never
allowed `open.spotify.com` — the same class of bug that broke every YouTube
course lesson on Aug 24, 2026. Effect: on a musician's public music page,
tapping a Spotify track's thumbnail/play button opened the "Now Playing" panel
with a silently-blocked, empty iframe instead of playing the song; only the
small hostname link at the bottom of the card (a real `<a target="_blank">`,
not a frame) still worked. YouTube was unaffected because its hosts were
already allowlisted. Fixed by adding `https://open.spotify.com` to `frame-src`.
Added a regression test (`csp-video-embeds.test.ts`) pinning the Spotify embed
host on both sides, mirroring the existing YouTube/Vimeo guard, so this can't
drift silently again.

## September 21, 2026 — Author-site SEO audit fixes (subdomain pages)

Audited four staging author sites (64 pages). Sitemaps, robots.txt, canonicals, lang/viewport/favicon and Person/Book/BlogPosting/BreadcrumbList schema were all fine; fixed what wasn't: (1) **meta/og descriptions contained raw rich-text HTML** ("<p>…</p>", and "<p></p>" for empty bios) — new `src/lib/meta-text.ts` (`toMetaDescription`) strips tags, decodes entities, caps at ~160 chars on a word boundary and falls back to a sensible sentence; applied to the site layout, About, book, blog post, flip book, series, course and music pages and their JSON-LD; (2) **the footer QR code's SVG <title> ("QR code linking to …") was the first <title> on every page**, ahead of the real one — replaced with role=img + aria-label on a wrapper; (3) **empty alt** on book preview thumbnails/lightbox (now "<book> — preview N"), theme hero banner, music list/track covers; (4) **AuthorLoft's Organization + WebSite JSON-LD was emitted on every author page** from the root layout — moved to the (marketing) layout so only platform pages carry it; (5) /books, /contact and /blog listing pages lost their og:image because a page-level openGraph replaces the layout's — they now include the author's profile image. Follow-up: the fallback descriptions used when an author has no bio/blurb were lengthened to 100+ characters (home, About, blog, series, book, course, flip book, music) — they were 33–50 chars, which reads as thin in a search snippet. Deliberately left: the two <h1> on the author home page (mobile and desktop hero variants, only one visible at a time). Not audited: custom domains (prod only) and custom pages.

## September 21, 2026 — Alt text on marketing banners (Bing SEO flag)

Bing Webmaster flagged images without alt text. A crawl of all 127 sitemap pages on staging found 0 images missing the alt attribute but 28 with an empty alt="": the hero banner rendered by MarketingPageHeader on 26 pages (Features, Pricing, the calculator, Bookstore + 7 genre pages, all 12 solution pages, Blog, News, Resources, FAQ) plus one Bookstore spotlight cover. Empty alt is correct for decorative images, but Bing counts it as missing. MarketingPageHeader now takes an optional backgroundImageAlt (omitted = still decorative), every banner now passes a plain description of what the image shows, solution-page banners get theirs from a new backgroundImageAlt field in landing-page-data.tsx, and Bookstore spotlight covers use "Book cover by <author>". Not audited: author subdomain sites and the admin area.

## September 21, 2026 — Cost Savings Calculator (`/pricing/calculator`)

New public page that helps a prospective creator compare building and running their own site with AuthorLoft, in dollars and hours. Three plain-language steps: how many books/courses/music lists they make, which website features they want (basics / Standard / Premium groups), and what an hour of their time is worth. The results panel shows first-year cost of doing it yourself vs. the AuthorLoft plan that covers their picks, money and hours saved, time to launch, a "how we worked this out" walkthrough, and a "where the prices come from" list with vendor links. AuthorLoft plan prices and limits are read live from the `Plan` table (fallbacks in `savings-calculator-data.ts`), so a Super Admin price change flows through; the matching plan is derived from the features chosen plus the plan's book/course/music limits. DIY tool prices are current published prices checked Sept 21, 2026 (annual-billing monthly equivalent where offered); hours are estimates — refresh both, and bump `PRICES_CHECKED`, in `src/lib/savings-calculator-data.ts`. Entry points: gold callout at the top of `/pricing`, footer link, sitemap entry; the calculator page has a "Back to pricing" link and keeps Pricing highlighted in the nav. **Shareable preset links** for ads: `?preset=author|courses|music|all` prefills the counts (author = 5 books, courses = 3 courses, music = 4 music lists, all = 3/2/2), and `books=`, `courses=`, `music=`, `rate=`, `hours=` override individual values; the same four presets also appear as "Start with an example" chips. The preset keys are in live ads — don't rename them. The canonical URL ignores query strings, so UTM-tagged links don't split the page in search. Hero banner: `public/hero-pricing-calculator-real.webp`. Also: a "you vs. AuthorLoft" bar comparison in the results; a one-line DIY-vs-Free comparison under the plan cards on `/pricing` (numbers come from `basicsSnapshot()` so they can't drift from the calculator); links to the calculator from the `/compare` hub, `/features` CTA and every solution landing page; and consent-gated PostHog events (`calculator_started`, `calculator_preset_selected`, `calculator_cta_clicked` with matched plan, first-year savings and product counts) via new `captureEvent()` in `src/lib/posthog-client.ts`.

## September 13, 2026 — Fixed prod outage: bot file-probe scan exhausted the DB connection pool

A Vercel error-log alert flagged tens of thousands of `PrismaClientInitializationError`/`PrismaClientKnownRequestError` failures in a ~2-minute window, taking down `/[domain]/[pageSlug]` (author custom pages) and, via a shared connection pool, `/blog/[slug]` and `/news/[slug]` too. Root cause traced through Vercel runtime-error clusters and Supabase logs: a bot swept ~94 known "leaked AI-agent-secrets" filenames (`.aider.conf.yml`, `secrets.yaml`, `api_keys.json`, `mcp.json`, `.cursor/mcp.json`, `backup.sql`, etc.) against author domains. `[domain]/[pageSlug]` had no fast-path rejection for file-shaped slugs, so every guess triggered two real Prisma queries (`author.findFirst`, `authorPage.findFirst`) — once from `generateMetadata`, once from the page component, since `resolveAuthorAndPage()` wasn't deduped. ~50K queries in under 2 minutes exceeded Supavisor's (Supabase's pooler) 200-client connection cap — the DB's actual `max_connections` is only 60, Supavisor multiplexes on top of that. Fixed by rejecting any `pageSlug` not matching `[a-z0-9-]+` (the exact charset already enforced at page-creation time in `src/app/api/admin/pages/route.ts`) before any DB call — verified against the real scanned paths and against legitimate slugs. Verified fixed on staging and in production (`apbedford.authorloft.com/secrets.yaml` → clean 404, no DB hit).

## September 10, 2026 — Raised signed-URL TTL to 24h for customer downloads

Closing a gap from the egress work above: the signed-URL reuse fix caches the same URL until shortly before it expires, but the actual `expiresIn` values were untouched — still the original 3600s (1 hour) for orders/ARC/reader-magnet/course-resource downloads. Since the reuse-cache TTL is derived from `expiresIn`, a short TTL caps how long that cache stays warm regardless of the reuse logic — at 1 hour, even a popular file's CDN cache entry churns hourly. Added `SIGNED_URL_TTL_DAY` (86400s) to `supabase-storage.ts` and applied it to the five customer-facing download routes (`orders/download`, `reader-magnet/download`, `arc/download`, `courses/lesson-resource`, `courses/workbook-resource`). Left the two internal 300s ones (admin manuscript-conversion fetches) alone — single immediate use, no repeat-download benefit. Safe to do: the real access check (payment status, download count, link expiry) happens at the app layer on every request before a signed URL is even minted, and per Supabase's own docs, revoking a token doesn't purge its CDN cache entry anyway — deleting the object is the actual way to cut off access, so token TTL was never the security boundary.

Also worth noting from the same review: a live `curl -I` on a pre-fix object came back `Cache-Control: no-cache` (not the "1 hour default" Supabase's docs describe), confirming the upload-time cache-control fix from the first entry below is a bigger win than characterized there — but it's not retroactive; only objects uploaded after that fix shipped get the new header.

## September 10, 2026 — Fixed Supabase Storage cached-egress drivers

Two root causes were pushing Storage egress costs up (surfaced via the Supabase org usage dashboard, Free plan): (1) `uploadToSupabaseStorage` never sent a `cache-control` header, so every object fell back to Supabase's 1-hour default TTL; (2) `getSupabaseSignedUrl` minted a brand-new signed URL (unique `?token=`) on every download request (orders, reader-magnet, ARC, course resources), which is a guaranteed CDN cache miss every time per Supabase's own docs — signed-URL caching keys on the exact token. Fixed by (1) adding an explicit `cacheControl` param defaulting to Supabase's own 3600s, with `ONE_YEAR_CACHE` passed at every upload call site whose path already embeds a timestamp (covers, hero images, logos, profile photos, blog images, book previews, marketing/SEO/social images) and is therefore never overwritten in place; (2) caching signed URLs (Redis, in-memory fallback) keyed by bucket+path+expiry+filename and reusing them until shortly before token expiry, so repeat downloads of the same file become cache hits instead of fresh origin fetches. Extracted the Redis client bootstrap (`getRedisClient`) out of `rate-limit.ts` into a new shared `src/lib/redis-client.ts` so both modules reuse the same connect/circuit-breaker logic rather than duplicating it. A follow-up pass confirmed the remaining upload routes (course files, audio, flip-book covers, specials, book files) also use `Date.now()`-random unique filenames, so those got `ONE_YEAR_CACHE` too. Supabase's Smart CDN (query-string-agnostic caching, higher hit rates) only auto-enables on Pro plan and above; this project is currently on Free.

## September 10, 2026 — Compress/resize images on upload to reduce Storage egress further

Caching (above) cuts how often a file gets re-transferred; this cuts how many bytes each transfer costs. No image processing existed on upload at all — whatever an author's browser/camera produced (easily 3-6MB per cover) was stored and served byte-for-byte forever, and several admin/marketing surfaces (bookstore quick-view, resources/guides index, admin list pages) render plain `<img>` instead of `next/image`, so they get zero automatic resizing either. Added `src/lib/image-processing.ts` (`optimizeImageForWeb`, using `sharp`, now a direct dependency): caps the longest side to a per-surface max (2000-2400px for covers/heroes/blog images, 1200px for profile photos, 1000px for logos), auto-orients from EXIF then strips it, and re-encodes as WebP (lossless for logos, quality 82 elsewhere) — a synthetic 3000x2000 test image dropped from 5.1MB to 1.08MB (79%) even with adversarial noise; real photos compress further. Falls back to the original bytes if re-encoding ever comes out larger or throws. Wired into every image upload route (covers, hero images, logos, profile photos, blog images, book previews, specials, flip-book covers, marketing/blog/SEO images). Two routes keep `convertFormat: false` (resize/recompress only, original format preserved) because WebP isn't safe there: SEO OG images (social-media link-preview crawlers don't reliably render WebP) and social-post images (forwarded to third-party posting APIs that expect JPEG/PNG). GIF and SVG are always left untouched (animation risk / vector, respectively). Swapping the remaining raw `<img>` surfaces to `next/image` is a separate, smaller follow-up.

## September 10, 2026 — Swapped public-facing `<img>` tags to next/image

Third and final pass on the Storage egress work above: `next/image` resizes/re-encodes on the fly and caches the result at Vercel's edge, so a page using it never re-pulls the full-size original per view the way a plain `<img>` does. Found 44 files still using `<img>` — almost all deliberately, marked with `eslint-disable-next-line @next/next/no-img-element`. Split into two real categories: file-picker previews built on `URL.createObjectURL()` (confirmed in `onboarding-guided-modal.tsx` and presumably others) which `next/image` genuinely can't optimize (it can't proxy a `blob:` URL), and everything else. Converted the 21 files that are both public-facing (real traffic) and not blob-preview cases: the 7 auth pages (shared static logo), `news/[slug]`, `blog/[slug]`, `guides/[slug]` (+ its related-posts thumbnail), `resources/[slug]`, `resources` index, `guides-index-client`, `bookstore-quick-view`, `bookstore` page (spotlight avatar + sample covers), `marketing-page-header` (shared banner used across Bookstore/Blog/News/Resources/etc.), `rebrand-hero` (homepage — 3 static full-image cards), and the author-site `courses/[slug]`, `courses` index, `bundles/[slug]`, and `reader-magnet-modal`. Used `fill` inside a `relative`-positioned, explicitly-sized wrapper for variable-aspect covers (adding the wrapper/`relative` where one didn't already exist), and explicit `width`/`height` for fixed-size assets (the auth logo, avatars, the reader-magnet cover). Left the other 23 files (admin/super-admin panels, blob-preview components) on `<img>` — low/no public traffic there, so little egress payoff, and several would need real behavior changes (`unoptimized` mode, or restructuring around blob previews) to convert safely.

## September 10, 2026 — Blog/guides cover images: fill the box instead of letterboxing; embedded body images stretch to column width

Two small visual fixes surfaced right after the `next/image` swap above, both pre-existing behavior that just got more visible. (1) `blog/[slug]` and `guides/[slug]` cover images used `object-contain`, which preserves the full image but leaves a background gap on whichever axis doesn't match the box's aspect ratio — switched both to `object-cover` (crop-to-fill) to match `news/[slug]`, which already did this. Left `resources/[slug]`, the `resources` index, and `bookstore-quick-view` on `object-contain` — those are document/book covers where cropping could cut off cover text, a different tradeoff than a blog hero photo. (2) One published post (`author-needs-a-website-in-2026`) has a body image embedded via the rich-text editor that's only 162×152px natively — `.rich-content img` / `.tiptap-editor img.rte-image` in `globals.css` only had `max-width:100%`, which caps size but never stretches a small image up, so it rendered tiny and left-aligned. Added `width: 100%` since the editor's `ImageExtension` is `inline: false` (block-only inserts, never small inline icons), so every embedded image should span the column regardless of its native size — confirmed via SQL that this is the only published post/guide with an inline image anywhere on the site, so no other content is affected. That one image will still look soft since it's a ~4-5x upscale of a genuinely low-res source; the layout is fixed but the author should re-upload it at a higher resolution to look sharp.

## September 8, 2026 — Raised music track-per-list caps

Free 15→20, Standard 50→75, Premium null (truly unlimited)→500. Not a storage-cost concern (each track is just a URL/title/description row) — Premium specifically moved from unlimited to a high soft cap as an abuse/import guardrail (each track save does a metadata fetch) and to keep a single playlist page browsable. `Plan.maxTracksPerList` DB values updated directly (live sitewide immediately, same as any Plan row); updated the one hardcoded copy of these numbers in the admin Music help modal.

## September 8, 2026 — Admin-side "no music sales" disclaimer

Added a prominent, unmissable banner (`MusicNoSalesBanner`) to the top of the Music admin index page and the list editor: playlists/albums are link-only, AuthorLoft doesn't host or sell music, no price field exists anywhere in the flow. Prompted by confirming there's genuinely no way today for an author to charge for a playlist/album — deliberate, since hosting music would open copyright/licensing liability the link-only model avoids. Admin-only per decision; public `/music` pages don't show any price/buy affordance so there's nothing there to clarify.

## September 8, 2026 — Plan pricing cut: Standard $9.99/mo, Premium $39.99/mo

Lowered subscription pricing: Standard $19.99→$9.99/mo ($199.99→$99.99/yr), Premium $59.99→$39.99/mo ($599.99→$399.99/yr). New live Stripe Prices created; existing subscribers keep their current price automatically (Stripe never moves an active subscription off the price it was created with — only the `Plan.stripePriceIdMonthly`/`stripePriceIdAnnual` pointer used by *new* checkouts changed). Updated every hardcoded price mention: pricing page metadata + comparison table, `/features` JSON-LD, marketing FAQs (landing-page-data, comparison-data), onboarding emails (mailer.ts, welcome-email-panel.tsx, and the two live `BroadcastTemplate` DB rows), `llms.txt`/`llms-full.txt`, and the feature-matrix docs/DOCX generator. Also fixed a pre-existing drift bug found along the way — `public/llms.txt` (the file Next actually serves at `/llms.txt`, unlike `public/llms-full.txt` which is shadowed by the `src/app/llms-full.txt` route) had Premium listed at $79.99, never $59.99.

## September 4, 2026 — Music pages redesign: album-style grid + interactive track cards

The public Music pages read as a plain list — redesigned both for a more playful, streaming-app feel:
- **`/music` index** — playlist cards are now square album tiles with a bottom gradient scrim, track-count chip, and a play button that scales in on hover.
- **`/music/[slug]`** — replaced the plain header + flat row list with a cinematic hero (cover image, gradient, big title, a "Play" button that opens the first track) and a grid of track cards, each with artwork, a big play/external button, description, and the source link/hostname.

All colors derive from each author's own `accentColor` via the existing `accentAsSurface`/`accentAsTextOn` contrast helpers, so it holds up for every author site. No AI/decorative imagery added — only real per-author cover art and thumbnails already in the DB.

## September 3, 2026 — Site-wide audit: 4 more one-click deletes with no confirmation

Following the Music delete-confirmation fix earlier today, audited all 48 files with a `DELETE` fetch call for the same gap (every destructive action must confirm first — see `feedback_delete_confirmation_standard` memory). Found and fixed 4 more:
- **Discount codes** (`admin/discount-codes/page.tsx`) — delete button removed a code immediately, no confirm.
- **Access requests** (`super-admin/access-requests/AccessRequestsTable.tsx`) — worse than most: optimistically removed from local state *before* the fetch even resolved, no confirm, no error handling.
- **Beta access codes** (`super-admin/beta-mode-panel.tsx`) — separate from the file's existing on/off confirm state, which didn't cover per-code deletion at all.
- **Custom OG/social-share image** (`super-admin/seo-panel.tsx`) — "Clear" button wiped a page's custom image immediately.

All four now use the same `confirm(\`Delete "X"? This cannot be undone.\`)` pattern already established in `book-form.tsx`/`course-form.tsx`. The other ~40 files with DELETE calls already had confirmation (native `confirm()` or a custom confirm modal) or weren't actually destructive (e.g. ending an impersonation session).

## September 3, 2026 — Fixed stale HelpTip deep-links; Music delete had no confirmation; edit/delete help articles

Fixed 7 of the 10 pre-existing `HelpTooltip` rows (flagged as a follow-up earlier the same day) — their `learnMoreUrl` used a stale `/admin/help#anchor` hash format the Help Center page never actually supported (it only handles `?article=<id>`), so "Learn more" silently landed on the general Help page instead of the specific answer. Matched each to its real article (e.g. `discount-codes` had been pointing at Plans & Billing entirely — now correctly points at "How do I set a book price and accept discount codes?"). Pure DB content fix, no code change, live immediately.

While researching accurate steps for the new edit/delete help content below, found Music's "Delete list" button had **zero confirmation** — one click permanently deleted the list, no undo, unlike both Books and Courses which confirm first. Added the same `confirm()` guard `music-list-form.tsx` was missing.

Added 4 new Help Center articles under "Managing Courses" / "Managing Music" (each subtopic previously only had the "add your first X" article from earlier today): "How do I edit an existing course/music list?" and "How do I delete a course/music list?" — including the reminder that unpublishing (not deleting) is the reversible way to hide something.

## September 3, 2026 — On-page "how it works" help for first Course/Music, parity check across Books

Audited existing help coverage before building anything new, since the picture turned out uneven rather than uniformly missing: Courses already had a rich on-page `CourseHelpModal` (triggered by a "How courses work" button in the editor) but zero presence in the DB-driven Help Center; Books had a solid Help Center article ("How do I add my first book?") but no on-page link at all; Music had neither.

- **Music**: new `MusicHelpModal` (`src/components/admin/music-help-modal.tsx`), mirroring `CourseHelpModal`'s pattern exactly — 6 sections (how lists work, adding tracks, YouTube import, cover & featured, publishing, plan limits), triggered by a "How music lists work" button now in `music-list-form.tsx`.
- **Help Center**: added two new topics, "Courses" and "Music" (previously both had zero articles — "Content & Books" was book-only despite the name), each with a "How do I add my first X?" article matching the existing article style. Added matching `HelpTooltip` rows ("course-first", "music-first") and wired `HelpTip` (?) icons next to the Curriculum section (course editor) and Tracks section (music editor) — both link through to the new articles.
- **Books**: added a lightweight "How adding a book works" link (opens the existing Help Center article in a new tab, not a new modal — that content was already good) to `book-form.tsx`, which previously had no on-page help of any kind.
- Both help modals now also link out to their full Help Center article ("View the full step-by-step guide in the Help Center") for readers who want more than the quick summary.

Flagged as a separate follow-up (found along the way, not fixed today): 6 of the 10 pre-existing `HelpTooltip` rows use a stale `/admin/help#anchor` hash-link format that the Help Center page doesn't actually support (it only handles `?article=<id>` for deep-linking) — those "Learn more" links silently land on the general Help page instead of the specific answer.

## September 3, 2026 — New /compare hub: tabbed Books/Courses/Music comparison tables

Added a new `/compare` page — a single hub with a Books/Courses/Music tab switcher, each tab showing a feature-comparison table against the competitors relevant to that category. Distinct from the existing deep-dive `/compare/[competitor]` pages (still book-only, e.g. `/compare/bookfunnel`), which are unaffected.

Competitors researched fresh rather than assumed, since these are public factual claims:
- **Books** (existing set, reused): Tertulia, Quilltips, StoryOrigin, BookFunnel.
- **Courses**: Teachable, Thinkific, Podia, Kajabi — the standard "creator economy" course-platform set (not enterprise LMS tools). AuthorLoft's real differentiators here: a free plan (none of the four have one), YouTube-playlist/CSV course import, and bundling with books/music on one site — honestly, AuthorLoft has no quiz/certificate/drip-content tooling, so those axes were left out of the table rather than claimed.
- **Music**: Linktree, Feature.fm, Bandzoogle, Beacons — link-in-bio and music-marketing tools, since AuthorLoft's music feature is link-only playlists (nothing uploaded/streamed), not a competitor to full streaming hosts like SoundCloud/Bandcamp. Verified Feature.fm and Linktree both have real free tiers (not just AuthorLoft), so "free plan" isn't a unique differentiator there — the honest angle is "a real website, not just a link page" vs. Linktree/Beacons, and the table includes one row (pre-save/smart-link campaigns) where Feature.fm's specialist tooling genuinely beats AuthorLoft, rather than curating only favorable rows.

New files: `src/lib/compare-hub-data.ts` (row data), `src/components/marketing/compare-hub-tabs.tsx` (client tab component). Added to the sitemap and linked from the pricing page's existing competitor table ("Teach courses or make music? See how AuthorLoft compares for those too").

Verified live on staging: deployment for commit `61534241` confirmed, all 3 tabs switch and show the correct competitors, no errors traceable to the new page.

**Same-day follow-up:** the page had exactly one entry point (that pricing-page link) — added a "Compare vs. the competition" link next to the existing "Compare every feature" link everywhere it appears, so discovery doesn't depend on scrolling to the bottom of a specific pricing-table section: the desktop Solutions dropdown (`marketing-nav-solutions.tsx`), the hero's own duplicate Solutions dropdown (`rebrand-hero.tsx`), the mobile menu (`marketing-mobile-menu.tsx`), and a secondary button on the `/solutions` hub page itself.

## September 3, 2026 — Music-support gap audit: dashboard checklist, onboarding emails, pricing table, hero picker

Ran a full audit ("is there anything we missed?") of Music support across the platform after today's earlier onboarding/marketing/theme work. Found and fixed:

- **Admin dashboard's own checklist** (`admin/dashboard/page.tsx`) required "Add your first book" as a mandatory step for every author regardless of `creatorType`, unlike `getting-started` and the onboarding controller which both already branched correctly — a Music-only author could never reach "all done." Now branches the required first-content step by creatorType (book/course/music), matching the existing pattern elsewhere.
- **Transactional onboarding emails were hardcoded to "book"** (`lib/mailer.ts`): the day-3 and day-7 reminder emails (subject, body, CTA button, and link target) now branch by `creatorType` via a shared `onboardingReminderCopy()` helper — a musician gets "Add My First Music List" → `/admin/music/new`, not a book nag. Threaded `creatorType` through the 3 call sites (`cron/onboarding-cleanup`, `super-admin/ghost-users`). The immediate welcome email couldn't be branched the same way — `creatorType` genuinely isn't chosen yet when it sends (it fires before the user ever sees the onboarding wizard) — so its "first 3 steps" and upgrade-pitch copy were genericized instead ("book, course, or music list" rather than assuming books).
- **Pricing page comparison table** fetched `musicEnabled`/`maxMusicLists`/`maxTracksPerList` but never rendered a Music row (Author Courses had one, Music didn't) — added to both the AuthorLoft-vs-plan-tier table and the AuthorLoft-vs-competitors table.
- **Branding → Hero "Banner Style" picker**: user reported "Author Left" and "Author Right" looked identical in the tiny preview diagram (both were 8px-text shaded boxes, mirrored but easy to miss). Verified the actual live rendering (`hero-banner.tsx`) genuinely differs between them — this was a picker-legibility issue, not a functional bug — replaced the diagram with a circular photo-icon whose left/right position makes the difference obvious at a glance.

Flagged as a separate follow-up (not fixed today, bigger scope): `src/lib/comparison-data.tsx` powering `/compare/[competitor]` pages is 100% book-only (77 "book" mentions, 0 "course"/"music").

## September 3, 2026 — 8 new Music Genre Palettes; "Minimal" page structure retired

Added 8 hand-crafted colour palettes for musicians (Rock, Country, Pop, Hip-Hop, Electronic/EDM, Jazz, Classical, R&B/Soul) to `src/lib/themes.ts`, matching the existing book genre palette system (full HSL colour system in `globals.css`, 9-swatch preview strip, mood tag). Kept as a separate `MUSIC_GENRE_PALETTES` export (not merged into `STYLE_PALETTES`) so `/admin/appearance` renders them in their own "Music Genre Palettes" section instead of one long mixed grid of book and music genres — same Standard+ availability as the book palettes.

**Same-day follow-up:** Gamma image generation stayed out of credits, so the user generated all 8 header images externally (Gemini/Grok) from prompts matching the existing book-hero art style (painterly illustration, no text/logos/faces). Moved into `public/images/themes/{id}-hero.jpg` (the existing auto-detection convention — no code change needed, see `scripts/gen-theme-hero-manifest.mjs`), re-encoded via `sharp`/mozjpeg from 500KB-1MB down to 49-175KB each to match the existing theme images' size range, and the manifest regenerated. All 8 (`rock`, `country`, `pop`, `hip-hop`, `electronic`, `jazz`, `classical`, `rnb`) now have real curated hero art.

Also removed the "Minimal" page structure (`/admin/appearance`'s Page Structure picker) at the user's request — zero live authors were using it, so the picker option, its `MinimalTemplate` component, and the `VALID_TEMPLATES`/render-switch entries were deleted outright rather than deprecated.

## September 3, 2026 — Homepage "See the actual product" now shows Books, Courses, and Music

The 3 screenshots in `ProductPreviewSection` (dashboard, theme picker, plus one author site) were all Books-only, same gap as the rest of the homepage work earlier today. Replaced with real screenshots of the founder's own live site (`apbedford.authorloft.com`, which has real published books, courses, and music) at its Books/Courses/Music-focused homepage states — converted from `.jpg` to `.webp` via `sharp` (`product-preview-books.webp`, `product-preview-courses.webp`, `product-preview-music.webp`).

Also restructured the layout: the old "1 big + 2 stacked" grid assumed a wide dashboard screenshot and a wide theme-picker screenshot; all 3 new images are full-page portrait screenshots (~585×780-877px), so stacking two of them in a narrow column would have made the section very tall. Changed to a 3-equal-column row (`repeat(3, 1fr)`, single column on mobile) so all three sit side by side.

## September 3, 2026 — Signup type (Book/Course/Music) surfaced in Super Admin + email targeting

`Author.creatorType` (what the author picked in the onboarding wizard) was tracked in the DB since it was introduced but never shown anywhere in Super Admin — no way to see or act on it. Added:
- **Authors list** (`super-admin/authors`) — a "Signed Up For" column (Book/Course/Music badge) plus a filter dropdown above the table.
- **Author detail page** (`super-admin/authors/[id]`) — the same badge in the metadata row, reusing the now-exported `CreatorTypeBadge` from the list's client component.
- **Mass Email panel** (Settings → Mass Email) — `AudienceFilter` extended from plan-tier-only (`FREE`/`STANDARD`/`PREMIUM`) to also include `BOOK`/`COURSE`/`MUSIC`, so a broadcast can target authors by signup type instead of just plan. `POST/GET /api/super-admin/broadcasts` share one `audienceWhere()` helper for both the recipient-count preview and the actual send.

Legacy `"both"` accounts (pre-dates the Music option) show a distinct "Book+Course" badge on the list/detail views rather than being folded into "Book" — but aren't one of the Mass Email targeting options, since that's a discontinued signup path.

## September 3, 2026 — Main landing page now advertises Books, Courses, and Music

The public homepage's messaging was 100% book-specific everywhere — hero headline ("You wrote the book. They keep the reader."), page `<title>`/OG/Twitter tags ("Your Books. Your Readers. Your Business."), and the JSON-LD `featureList`/`HowTo` structured data — despite Courses and Music (shipped Aug 24) being live features nobody landing on the homepage would ever learn about. Also found `/solutions` has a real "Sell Online Courses" entry but zero mention of Music at all; flagged separately as a follow-up rather than bundled into this change.

Changes, scoped to what the user approved:
- **Hero headline** (`rebrand-hero.tsx` fallback + the live `PlatformSettings.heroHeadlineLine1/2/heroSubheadline` DB row, updated directly via SQL since that content is DB-backed and bypasses the dev→staging→prod code pipeline entirely — it's live on production immediately): "You wrote the book. They keep the reader." → "You made the work. They keep the fans."; subheadline now explicitly says "whether you're selling books, courses, or music."
- **Hero carousel** (`PainSolutionCards` in `rebrand-hero.tsx`, an existing 6-card auto-rotating pain/solution carousel that was Books/Authors-only, one card literally titled "For Authors") — added two cards: "For Course Creators" and "For Musicians", same pain/solution format.
- **New "Built for every kind of creator" section** (`page.tsx`, `BuiltForSection`) — a 3-column strip (Authors / Course Creators / Musicians, one line each) placed directly under the hero, before the existing "What actually changes" section.
- **SEO**: page title/OG/Twitter widened to "Your Books. Your Courses. Your Music. Your Business.", JSON-LD `featureList` gained "Online Course Creation & Sales" and "Music Lists & Link-Only Playlists", and the `HowTo` steps' copy now mentions all three content types instead of only books.

**Follow-up same day:** a screenshot review caught that the two new carousel cards reused two of the five existing hero-card photos (`hero-card-3.webp`, `hero-card-4.webp`) — thematically generic ("Email Marketing platform" dashboard, "One Platform" task-manager mockup) rather than course/music-specific, since no matching real photography exists yet (this project's imagery rule is real/provided photos only — no AI or fabricated imagery — so new ones need sourcing, tracked as a to-do rather than blocked on). Also added a `CreatorBadgeRow` "splash" directly above the hero H1 — three small pill badges (Authors / Course Creators / Musicians with matching icons) so the multi-creator message is visible in the very first viewport, not just in the rotating carousel further down.

**Second follow-up same day:** user supplied 3 real, fully-composed photos (books/wax-seal, tablet+course-curriculum, turntable+vinyl+guitar — converted from `.jpg` to `.webp` via `sharp` to match the site's existing hero-card asset convention: `hero-card-books-real.webp`, `hero-card-courses-real.webp`, `hero-card-music-real.webp`) to replace the mismatched placeholders on the "For Authors"/"For Course Creators"/"For Musicians" carousel cards. These photos already have their own badge/headline/pain-solution text baked in, unlike the other 5 abstract cards — `PainSolutionCards` in `rebrand-hero.tsx` now has a `fullImage` branch that renders those 3 as plain images with no HTML text/scrim overlay, instead of double-rendering text on top of already-composed imagery.

## September 3, 2026 — Signup onboarding gets a Music path; "Both" option retired

The "What will you create first?" wizard shown to new signups offered Book / Course / Both — Music (shipped Aug 24) had no path through it at all. Replaced "Both" with a "Music" option: after the bio step it saves the author's profile and hands off to the existing `/admin/music/new` page (paste-links / YouTube-import form) rather than duplicating that UI as a wizard step — the author can save with just a title and add tracks later. Picking Music also switches off the Books/Courses nav links (`PUT /api/admin/nav-settings`) since a music-first author isn't publishing either. `creatorType` is now `"book" | "course" | "music"`; legacy `"both"` accounts are treated like `"book"` everywhere that value is read (`onboarding-controller.tsx`, `getting-started/page.tsx`) since the column is informational-only and never rewritten after signup.

Also fixed: `POST /api/admin/music` never stamped `onboardingCompletedAt` the way first-book/first-course creation does — a music-only signup would have been caught by the `onboarding-cleanup` cron's day-14 ghost-account deletion (which only checks for a *book*) despite having a live music list. Added the same stamp there.

**Follow-up same day:** the music editor's Published/Featured checkboxes existed already but gave no active warning that an unpublished (draft) list stays invisible on the public Music page — added an amber reminder banner under those checkboxes, shown whenever "Published" is unchecked. Also relabeled the entity from "Music List" to "Music List / Album" across the admin surfaces an author actually sees creating one — `/admin/music` (page heading button, empty state), `/admin/music/new`, the editor's title field and Create button, and the onboarding/getting-started checklist items — since authors building a discography think in "albums," not "lists."

## August 30, 2026 — Hero Focus: homepage hero now showcases Books, Courses, or Music

Authors who run Courses or Music (or all three, alongside Books) can now pick which one their homepage hero — and the sections right below it — showcases, instead of everything always assuming Books. The picker (Branding → Hero tab) only offers content types the author actually has published — an author with only Books+Music can't select Courses, and an author with just one type published sees an informational line instead of a real choice.

New `Course.isFeatured` column (mirrors `Book.isFeatured`, applies to both `kind: COURSE` and `kind: MUSIC` rows) and `Author.heroFocus` (nullable; a stale choice — e.g. the author unpublished everything of that type — self-heals back to an available type at render time rather than showing a dead hero). Also fixed a pre-existing gap in `plan-limits.ts`'s `OPEN_LIMITS` fallback: it was missing `musicEnabled`/`maxMusicLists`/`maxTracksPerList`, so a plan-less author could never create a Music list at all — without this fix, that author population could never reach the "all 3 types published" state Hero Focus is designed to expose.

**Homepage, per template:**
- `hero-banner.tsx` (Classic, Bold) branches CTA label ("Buy Now"/"Enroll Now"/"Listen Now"), link target, cover art, and the "Meet the Author"/"Meet the Creator" person-label by resolved focus. The eyebrow above the author's name shows the featured item's own title for Courses/Music instead of the author's free-text `heroTitle` (which is Books-only content, often stale once a profile branches out — confirmed live on a real profile whose `heroTitle` was literally an old book title).
- Cinematic has no `<HeroBanner>` call (a custom inline hero instead) — its eyebrow, "Browse X" CTA, and "Meet the Author"/"Meet the Creator" CTA were branched separately to match; its distinct "Featured Release" section stays Books-only.
- Below the hero, the old always-on "Featured Books"/Series sections now only render for Books focus — Courses/Music focus gets its own equivalent "Featured Courses"/"Featured Music" (Classic) or "All Courses"/"All Playlists" (Bold, Cinematic) grid instead of a blank gap. Cover art for Courses/Music is 16:9 (matching how it's treated everywhere else on the site), not the 2:3 book-portrait ratio it initially inherited.

**Admin:** a "Featured" toggle on both the Course and Music List editors (only one item per kind can be featured at a time — enforced server-side, mirrors the existing `Book.isFeatured` single-select pattern), plus a quick-toggle star added directly to the `/admin/courses` and `/admin/music` list rows so switching which item is featured doesn't require opening the edit page. The Music list page was also brought up to the same visual richness as the Courses list (cover thumbnail, badges, description preview — it was a bare single-line list before). The Hero Focus picker itself lives on Branding → Hero tab, options gated to published types only.

**A production incident during this build, worth recording:** an attempt to give the Courses/Music cover art the same mouse-tracked 3D tilt hover effect Book covers have required making `FlatCoverCard` a Client Component — which then intermittently 500'd in production ("Functions cannot be passed directly to Client Components") across three different fix attempts (bare icon prop → pre-rendered icon element → string discriminant), each verified against a re-used browser tab whose console buffer never cleared between checks, which produced misleading "still broken" readings for longer than the bug was likely actually alive. Resolved by reverting `FlatCoverCard` to a Server Component with a plain CSS hover lift/scale instead — no client boundary, so that failure class is structurally impossible. **Lesson for future browser-based verification: open a fresh tab (or read a fresh network request's status code) rather than re-reading console messages in a reused tab — the console buffer accumulates across page loads and does not reflect only the current one.**

A follow-up code review (before promoting to prod) also caught and fixed: the portrait hero layout's eyebrow missing the same featured-item fix as the other layouts; Cinematic's second hero CTA never switching to "Meet the Creator"; creating a new featured music list not un-featuring existing ones (the single-featured-item rule silently breaking for that one entry point); and admin star-toggle buttons showing a stale gold star on sibling rows after a toggle. `/features` and `docs/FEATURE_MATRIX.md` both got a Hero Focus row, which had been missed at first ship.

## August 30, 2026 — Alphabetized the Pages & Navigation menu-item list

`/admin/pages`'s built-in menu-item toggle list (About, Books, Specials, etc.) was in an ad-hoc order. Reordered alphabetically by label; Home stays pinned at the top since it's rendered separately as the always-on row.

---

## August 28, 2026 — Vault visual identity extended site-wide; corrects the August 15 "homepage-only" record

The August 15 entry below (and the `memory/project_visual_identity_vault.md` it pointed to, which turned out not to exist) said Vault was scoped to the homepage only, pending "a follow-up pass." That was already inaccurate by the time this work started: Vault had quietly leaked into several shared components — the sitewide nav, the shared page-header band, pricing, features, FAQ, contact, and resources — through **four uncoordinated patterns**: a canonical `VAULT` import, locally duplicated `const VAULT` copies (two separate files), raw Tailwind hex classes with no token reference, and hex values hand-copied by value with no import at all (`marketing-nav.tsx` — invisible to a `grep "VAULT"` audit). Every other public page still ran the old Playfair/Inter, navy-gold-pill, centered-heading system in parallel, so the site had a jarring quality drop the moment a visitor clicked off the homepage.

Fixed properly, in six batches, each pushed to `dev` and verified on staging before promotion:

1. **Token architecture.** Promoted `VAULT` into a real Tailwind v4 `@theme` block in `globals.css` (`--color-vault-*`, generating `bg-vault-surf`, `text-vault-gold`, `rounded-vault`, `font-vault-display`, etc.) as the single source of truth. `vault-theme.ts` is now a documented mirror for the handful of call sites that structurally need a raw JS value (inline SVG fill, numeric radius), not the canonical source. Added four primitives — `VaultButton`, `VaultCard`, `VaultSection`, `VaultBadge` — under `src/components/marketing/vault/`. Migrated the sitewide nav (+ its dropdown/solutions/mobile-menu sub-components, which turned out to be the "copied by value" drift instance) and the footer, which is now restyled onto a light "cream" companion palette instead of an unrelated bespoke color set.
2. **Pricing + features** — the highest-traffic conversion pages, plus `marketing-page-header.tsx` (the shared hero band used on bookstore/blog/news/FAQ/guides/resources/contact), whose multi-stop gradients now read the underlying `--color-vault-*` CSS custom properties directly.
3. **All 12 solution pages** via the single shared `landing-page.tsx` component. Also fixed a fifth drift instance here: the hero-title accent word on every one of those 12 pages used `#D4AE6A`, a near-but-not-quite gold left over from an earlier, fully superseded "Rebel" design pass (`animated-sections.tsx` and siblings — confirmed unused, left in place rather than deleted since removing dead code wasn't in scope) — corrected to the real `vault-gold` (`#d6a94a`).
4. **FAQ, blog, news, guides, resources** — content/list pages sharing a common shape. Found and fixed a real, previously-invisible rendering bug along the way: several files used `var(--font-heading, serif)` expecting the fallback to kick in, but `--font-heading` **is** globally defined (it's the per-author-site Playfair token), so the fallback never activated — these headings were silently rendering in Playfair instead of Vault's Georgia display face. `testimonials-section.tsx`/`faq-section.tsx` were investigated as candidates for this batch but confirmed unused (no live imports) and left untouched.
5. **Bookstore** — the largest piece (~1650 lines across 9 components + 2 routes), previously deferred once already for its size. Verified the interactive parts explicitly on staging (search/genre/format/price filtering, pagination, the quick-view modal) since state logic and styling are interleaved in `bookstore-grid.tsx`.
6. This entry, plus a proper `memory/project_visual_identity_vault.md` (previously referenced but missing) documenting the real final state.

**Confirmed out of scope, still on the old/other systems:** the admin UI (separate hand-maintained dark-mode class allowlist), per-author public sites (`src/lib/themes.ts`, a different theming system entirely — not touched or renamed), and legal/`/compare` pages (inherit the new nav/footer/typography from batch 1 automatically; no dedicated redesign pass, by decision).

## August 25, 2026 — Book preview video upload was impossible above ~4.5 MB

Reported as `Unexpected token 'R', "Request En"... is not valid JSON` when uploading a 9.7 MB MP4 to a book's preview media.

Nothing was wrong with the file. `/api/admin/upload/book-preview` took the bytes as a multipart POST through a Vercel function, and **Vercel caps request bodies at 4.5 MB**. The route's own table advertised **50 MB for MP4** — a limit it could never honour, because the platform rejected the request first with a plain-text `Request Entity Too Large`. The client then called `.json()` on that text, so the author saw a JSON parse error instead of "too big". Every video worth uploading failed this way; only small images ever got through, and even a 5 MB image (the route's own image limit) would have failed.

Fixed with the two-step direct upload the codebase already uses for book files — whose own comment says it exists to bypass exactly this limit. New `book-preview-url` returns a signed Supabase URL, the browser PUTs straight to storage, and `book-preview-complete` records the row. The bytes never pass through us, so the 50 MB limit is now real.

Alongside it:

- **Limits are stated on the page**, as asked — "Images up to 5 MB · Video (MP4, MOV) up to 50 MB · Audio (MP3) up to 20 MB" — generated from `src/lib/preview-media-limits.ts`, the same table the server enforces, so the label can't promise what the upload refuses.
- **Oversized and unsupported files are refused instantly**, before any upload, naming the file, its actual size and the actual limit.
- **Non-JSON error bodies are handled.** A 413 or gateway page now produces a readable message rather than a parse error — the class of bug that made this one so opaque.
- **Replaced files are deleted from storage**, which the old route never did, leaving orphans in the bucket on every re-upload.
- **`.mov` is now accepted** (what iPhones actually record). The `book-previews` bucket enforces its own mime allowlist, so `video/quicktime` was added there too — checked against the live bucket rather than assumed, and pinned by a test asserting the app's limits never exceed the bucket's 50 MB cap or include a type it would reject.

8 new tests. Suite green at 148; `next build` clean.

## August 24, 2026 — Author sitemaps now cover every public page

End-of-day audit comparing every route under `(author-site)/[domain]` against what the sitemap actually emits. Four families were public, had correct canonicals after the morning's canonical fix, and were submitted nowhere: **`/courses` and `/courses/[slug]`, `/bundles/[slug]`, `/specials`, and `/series/[slug]`**. Google had no route to them except by following links.

All four added, gated on the same nav-toggle and plan conditions the nav itself uses, so the sitemap can't advertise a page the visitor can't reach. Index pages are only submitted when they have content (matching the existing flip-books pattern), `/specials` only when there's an active offer, and `/bundles` is deliberately excluded because it only redirects to `/books?tab=bundles` — the detail pages are the real content.

Also fixed while there: the music block checked `navShowMusic` but not `plan.musicEnabled`, so a plan-hidden music page could still have been submitted. It now matches `getNavPageVisibility`.

Verified by re-running the audit: of 26 public routes, 17 are covered and 9 are intentionally excluded (checkout, success, gated learn/print, course access, the `/bundles` and `/media-kit` redirects, and per-author `/legal`). **Zero missing.**

## August 24, 2026 — Warn on the admin screen when a public page is hidden

The show/hide toggles live on `/admin/pages`, but the work happens on the catalog screens — so an author could spend an afternoon adding courses that no visitor can reach and get no hint why. Each catalog screen now carries a banner at the top when its public page is switched off: Books, Flip Books, Bundles, Courses, Music, Specials and Blog.

It distinguishes two different problems, because they have different fixes and conflating them sends the author in a circle:

- **Toggle off** — amber: the page is hidden from the menu, with a link straight to Pages → Navigation Menu, and a note that the URL still works if linked directly.
- **Plan doesn't include it** — grey: no switch would help, so it points at the plan instead.

The rules live in `getNavPageVisibility()` in `src/lib/site-pages.ts`, deliberately next to `getAuthorSitePages()` whose conditions it mirrors, and 22 tests assert the two **agree** — for every page, on toggle-off and on plan-blocked. A banner whose logic has drifted from the nav is worse than no banner, since it would confidently state the opposite of what visitors see. That is the same drift that hid the Music toggle earlier today, when a gate read a Plan column its query never selected.

Suite green at 140; `next build` clean.

## August 24, 2026 — Upload a banner image for a music list

The music form only accepted a cover as a pasted URL. It now uses `CoverUpload` — the same component the course editor uses — so a banner can be dragged in or picked from disk, with the paste-a-URL option still there behind the link button. Uploads go to the existing `/api/admin/upload/cover` route (jpeg/png/webp/gif, 5MB), so no new endpoint or storage path. Works on both the new and edit forms, since they share one component.

Fixed alongside it: the same image was being rendered **16:9 on the music index card but cropped to a 160px square on the list's own page**, so one upload looked wrong in one of the two places — and "banner" is the shape people will actually upload. The detail page now leads with a 3:1 banner, falling back to the placeholder tile only when a list has no image at all.

## August 24, 2026 — Bulk paste for music links, and tabs on the music admin

Adding an album a link at a time was the obvious friction. `/admin/music` now takes a pasted block: one link per line, with an optional title and note after it separated by a **Tab**, a **comma**, or a **|**.

Tab is checked first on purpose. Copying cells out of Excel or Google Sheets produces tab-separated text, so **pasting a spreadsheet selection just works** — link / title / note columns land in the right fields with no CSV export, no file upload, and no column-mapping wizard. That was the deciding argument against building a CSV importer here: the backlog already records (line 132) that the course CSV importer failed its users because "nobody's existing course lives in that shape", and nobody keeps a spreadsheet of their music links either. A CSV importer would have asked authors to do manual work in Excel *before* they could do the import meant to save them manual work. XLSX would also have meant a new dependency — the repo only carries Papa Parse, which is CSV-only.

Parsing runs live in the browser as you type, so the rules are demonstrated rather than only described: recognised tracks are listed with their provider as you paste, and unusable lines are named rather than silently dropped. Splitting stops after three fields, so a comma inside a note survives. Blank lines and `#` comments are ignored.

Both bulk methods now sit behind tabs (**YouTube playlist** / **Paste links**) in one card, so the page shows one at a time instead of stacking panels. The author's own lists stay visible below rather than being hidden behind a tab — tabbing the input methods declutters without burying their content. Tab styling matches `branding-form.tsx`.

Pasted lists land as drafts, like the playlist importer, and go through the same `POST /api/admin/music`, so plan caps, metadata and slug checks are unchanged.

8 new tests pinning the format contract (bare links, tab/comma/pipe separators, spreadsheet paste, commas inside notes, canonical URL normalisation, invalid-line reporting, CRLF, empty input). Suite green at 118; `next build` clean.

## August 24, 2026 — YouTube playlist import for music lists

The same importer the courses page got earlier today, now on `/admin/music`: paste a public playlist, every video becomes a track with its title, notes and artwork, saved as a draft list to review before publishing.

The playlist fetching is shared outright — `lib/youtube-playlist.ts` (URL parsing, Data API v3 with pagination when `YOUTUBE_API_KEY` is set, RSS fallback otherwise) is untouched. Only the mapping is new, because a music track is a link row rather than a lesson. Creation goes through the ordinary `POST /api/admin/music`, so list limits, slug collision, per-track metadata and the track cap all behave identically to a hand-built list.

The plan's tracks-per-list cap is applied at preview time and reported ("the first 15 of 40 are shown"), and the list-count limit is checked *before* the playlist is fetched, so an author who is already at their limit is told immediately rather than after reviewing forty tracks.

Also moved: **"Music Videos" from a course to a music list.** Fourteen YouTube lessons with notes, built as a course before music lists existed. Targeted by id, nothing deleted, reversible with a single UPDATE recorded in the migration. Two fixes had to land first, because the move would otherwise have destroyed content: the public music page didn't render per-track notes (eight of the fourteen have them), and the music admin replaces every track row on save, which would have flattened them — including one containing an image. Tracks now carry an editable note, and original markup survives a save that didn't change the wording.

6 new tests. Suite green at 110; `next build` clean.

## August 24, 2026 — Music pages for author sites (link-only, no hosting)

Authors can publish playlists of music they already host elsewhere. Nothing is uploaded or stored — a track is a link to a public streaming page — so the feature carries no storage or bandwidth cost, which was the explicit constraint.

**Courses and music share one model.** `Course.kind` (`COURSE` | `MUSIC`) discriminates; a music list is a Course with one module whose lessons are tracks, each lesson's `videoUrl` holding the streaming link. That reuses the whole tree rather than duplicating it — but it means **every list-style Course query must filter on `kind`**, or music leaks into course surfaces. All 36 call sites were audited: the public and admin course lists, the bookstore section, the discount-code picker, `/courses/[slug]` (detail, learn and print — otherwise a music list renders at a courses URL), plan-limit and badge counts, and the checkout/enrol paths (a music list must not be purchasable). Two queries are deliberately **left unfiltered and commented** to say so: slug uniqueness is `@@unique([authorId, slug])` across both kinds, so dedup that filtered by kind could mint a colliding slug.

**Two render modes, because embeddability isn't ours to decide.** Suno serves `frame-ancestors 'none'` and `X-Frame-Options: SAMEORIGIN` — verified against a live share URL, not assumed — so no site anywhere may iframe it. YouTube and Spotify embed; Suno and everything else render as a link card with artwork and title, opening in a new tab. An unknown host degrades to a card rather than failing, so a provider we've never seen works the day it's pasted, and adding a provider later is an upgrade rather than a fix. Treating a non-embeddable host as embeddable is exactly what produced the blank grey box in the course-video bug earlier the same day.

**Click-to-play, reusing the `book-preview-gallery` pattern:** only the opened track mounts an iframe, so a 50-track list costs one embed rather than fifty. That's what makes the track cap a product decision instead of a performance ceiling.

**Metadata is fetched once, at save time** (`og:title` / `og:image`), so public pages never call a third-party site per view. That fetch takes an author-supplied URL, so it is HTTPS-only, refuses loopback/private/link-local/metadata addresses, times out at 6s, and caps the read at 256KB. YouTube artwork is derived from the video id without any fetch at all. Thumbnails render through `next/image`, which proxies via our own origin — so arbitrary artwork hosts need no `img-src` entry.

Plan limits, mirroring books and courses: **5 / 20 / unlimited lists**, **15 / 50 / unlimited tracks** per list. Applied to the live `Plan` rows in the same migration. The `navShowMusic` toggle sits alongside the other nav switches, and an author's first music list flips it on so the page they just made is reachable.

Schema applied to Supabase via MCP before any code shipped, per the migration workflow: `Course.kind` (+ `(authorId, kind)` index), `CourseLesson.thumbnailUrl`, three `Plan` columns, `Author.navShowMusic`. No new tables, so no new GRANTs. Both migrations recorded under `prisma/migrations/`.

Sitemap, canonicals and `/features` updated in the same change. 20 new tests (URL resolution across providers, Open Graph parsing against tags Suno actually serves, and the row builder's cap/skip/title-fallback behaviour); full suite green at 97, `next build` clean.

**Not built, deliberately:** uploads and hosted audio (cost), and selling music (checkout is revenue-critical and stays course-only — the guards are in place).

## August 24, 2026 — Editor images had no way to remove them; unsupported video hosts rendered nothing

Two reports from the same course-lesson screen.

**No way to remove an image in the rich text editor.** The toolbar had an insert-image button and nothing else — removing one required knowing to click the image and press Delete, which nothing on screen indicated. Links already had exactly this affordance (a Remove-link button that appears when a link is active), so images now mirror it: select an image and a Remove-image button appears in the toolbar. Editor images also get `cursor: pointer` so it's visible that clicking does something — scoped to `.tiptap-editor img.rte-image`, deliberately not `.rich-content img`, which is also the public render on blog posts and lessons.

Worth being straight about the diagnosis: this was fixed as a missing affordance, not a reproduced failure. Clicking an image should already produce a ProseMirror node selection (the selected-node outline is styled, and the editor's state wiring through `course-form.tsx` round-trips correctly), so keyboard deletion was most likely working and simply undiscoverable. Without an admin session there was no way to drive the editor interactively and confirm which of the two it was. If Delete genuinely doesn't work on a selected image, the new button will surface that, since it runs `deleteSelection()` on the same selection.

**A lesson video from any host but YouTube or Vimeo rendered nothing at all.** `extractVideoEmbed` returns null for anything it can't turn into an embed, and the video block was simply skipped — so a lesson with a Loom, Wistia, or bare `.mp4` link looked like it had no video, with no hint one was attached. Those lessons now render a "Watch the video for this lesson" link out to the URL instead of dropping it silently. Only seed data (`example.com` rows) hits this today, so nothing live changes appearance.

The flip-book admin preview iframe, blocked by the same CSP as the lesson videos, is deliberately still untouched — its URLs are arbitrary author-supplied hosts and allowlisting them is a separate decision.

## August 24, 2026 — Course lesson videos were blocked by our own CSP

Reported as "why is the public page showing 2 different image placeholders?" on a course lesson. It wasn't two images. The lower one was a real cover image loading fine from Supabase; the upper grey box with a broken-content icon was the lesson's **video `<iframe>` being blocked by our Content-Security-Policy**.

`extractVideoEmbed()` in `courses/[slug]/learn/page.tsx` rewrites an author's watch URL to `https://www.youtube-nocookie.com/embed/…` (or `player.vimeo.com`), but `frame-src` in `next.config.ts` listed only the three Stripe hosts. The browser refused to load the frame, and a blocked iframe paints as an empty box — so the lesson looked like it had a broken image.

This had been true since courses shipped June 27, 2026: **no course lesson video has ever played in production.** Checked against the live DB — 19 lessons carry a `videoUrl`, 14 of them YouTube (the other 5 are `example.com` seed rows), so 14 real lessons were rendering a dead grey box. It also silently undercut the YouTube playlist importer shipped earlier the same day, whose whole output is lessons with YouTube `videoUrl`s.

`frame-src` now also allows `www.youtube-nocookie.com`, `www.youtube.com` and `player.vimeo.com` — the exact hosts `extractVideoEmbed` can emit, nothing wider.

Guarded by `src/__tests__/csp-video-embeds.test.ts`, which asserts frame-src covers every host the embed helper produces, that Stripe's frames still work, that the directive never becomes a wildcard (which would make the test vacuous), and that the learn page still targets the hosts the test pins — so retargeting the helper can't quietly break the link again. Confirmed the guard fails when the hosts are removed.

Two related things found and deliberately **not** changed:
- **The flip-book admin preview iframe** (`flip-book-form.tsx`) is blocked by the same policy. Its URL is arbitrary author-supplied (Heyzine/Issuu/FlipHTML5/…), so allowlisting it means either naming every provider or weakening `frame-src` platform-wide — a real decision, not a drive-by fix. The public flip-book page is unaffected: it uses a `target="_blank"` link, not an embed.
- **Lessons whose `videoUrl` is neither YouTube nor Vimeo** render nothing at all — `extractVideoEmbed` returns null and the block is skipped silently, with no "unsupported video host" message. Only seed data hits this today.

## August 24, 2026 — Course import from a YouTube playlist

First concrete piece of the ⭐ course-import strategy item (backlog, flagged Aug 21): accept a course in a form creators actually already have. A playlist URL pasted on `/admin/courses/import` becomes a reviewable draft course — one lesson per video, titles and descriptions pre-filled, each video embedded — without retyping a single lesson title, which is exactly the success test that item defined.

How it's built, and what it deliberately reuses:

- **`src/lib/youtube-playlist.ts`** — URL parsing (playlist links, watch-URLs with `&list=`, bare IDs; rejects Watch Later/Liked/auto-mixes, which no server can fetch), fetching, and mapping into `MappedCourseImport`, the exact shape the existing import endpoint takes.
- **Two data paths**: with `YOUTUBE_API_KEY` set (new optional env var in `required-env.json`), the Data API v3 pages through the whole playlist (capped at the importer's 500-row limit, private/deleted placeholder entries skipped). Without a key it falls back to the public playlist RSS feed — YouTube caps that at the 15 most recent videos, so the preview warns and imports what it can rather than failing. **The RSS parser was verified against a real downloaded YouTube feed, not just synthetic fixtures** — worth stating because the first synthetic test passed while a scratch copy of the regex silently failed on the real thing.
- **Preview route** `/api/admin/courses/import-youtube` returns the mapped course for review (editable title, per-lesson list); **creation then goes through the existing `POST /api/admin/courses/import` unchanged**, so plan-limit slicing, title dedup, draft-only status, `navShowCourses`, and the onboarding/PostHog side effects all live in exactly one place still.
- **Lesson content safety**: video descriptions are plain text but lesson `contentHtml` is rendered HTML — descriptions are escaped and paragraph-wrapped so nothing in a description can ever be parsed as markup.
- **`videoUrl` stores the plain watch URL**, which the `/learn` viewer's `extractVideoEmbed` already converts to a `youtube-nocookie` embed; a test pins that round-trip.
- **UI**: `YouTubeImportPanel` sits above the CSV wizard on the import page, styled to match it (URL → preview with editable course title → draft import → results with "Go to My Courses").

Also: added a **Courses Import** row to `/features` (`feature-matrix.tsx`) and `docs/FEATURE_MATRIX.md` — the Aug 7 CSV importer had shipped without one, exactly the gap the "check /features on any feature change" rule exists for; the new row covers both paths under the same `coursesEnabled` gating.

Tests: `src/__tests__/youtube-playlist-import.test.ts` (10 cases — URL shapes, RSS parsing incl. empty descriptions, HTML escaping, the import-shape mapping, the embed round-trip). Full suite green at 69; `next build` clean.

**To lift the 15-video RSS cap:** create a YouTube Data API v3 key (free tier is ample — ~1 unit per 50 videos) and set `YOUTUBE_API_KEY` in Vercel (Production + Preview + Development, no branch scoping). Everything works without it; long playlists just truncate with a warning until it's set.

## August 24, 2026 — Author-site pages all canonicalised to the author's homepage

Found while chasing a Search Console "Alternate page with proper canonical tag" report. That status is informational — Google saw a canonical and honoured it — but one of the four URLs led somewhere worse.

`(author-site)/[domain]/layout.tsx` set `alternates: { canonical: baseUrl }`. Next merges layout metadata into every page beneath it, so that canonical **cascaded to every author-site page that didn't override it**. Only three did: `/blog`, `/blog/[slug]` and `/books/[slug]`. Everything else — `/about`, `/books`, `/contact`, `/flip-books`, `/flip-books/[slug]`, `/courses`, `/bundles`, `/series/[slug]`, `/specials`, `/legal` and custom `[pageSlug]` pages — told Google it was a duplicate of the author's homepage.

The sitemap was simultaneously submitting those same URLs as distinct pages, so the two directives contradicted each other outright. Google honours the canonical, so none of them could rank. Confirmed live before fixing, on a real author site:

```
/           -> https://apbedford.authorloft.com   correct
/blog       -> .../blog                           correct
/about      -> https://apbedford.authorloft.com   WRONG
/books      -> https://apbedford.authorloft.com   WRONG
/contact    -> https://apbedford.authorloft.com   WRONG
/flip-books -> https://apbedford.authorloft.com   WRONG
```

On that one author, 10 of the 27 URLs in its own sitemap were self-suppressing. This applied to every author site on the platform. Book detail pages and blog posts were already correct, which is likely why it went unnoticed — the highest-value content was unaffected.

The layout no longer sets a canonical at all, and every page now declares its own. Pages that should never be search results say so explicitly rather than relying on the cascade to suppress them as a side effect: `/books/[slug]/buy`, `/books/[slug]/success`, `/cart/success` and `/courses/[slug]/learn` get `robots: { index: false, follow: false }`, and `/courses/access` gets a tiny `layout.tsx` carrying the same rule because the page itself is a client component and cannot export metadata. `/courses/[slug]/print` already had it. `/media-kit` and `/bundles` are pure redirects and need nothing.

Three author selects had to gain `slug` / `customDomain` so `getAuthorBaseUrl()` could build the URL — `contact`, `legal`, and `[pageSlug]` were each fetching only display fields.

Guarded by `src/__tests__/author-site-canonicals.test.ts`, which is a source-level scan rather than a rendering test: it asserts the layout sets no `alternates`, that every author-site page either declares a canonical or opts out of indexing, and that nothing but the home page canonicalises to the bare site root. Verified it actually catches the regression by reintroducing the cascade and watching it fail. 27 assertions, full suite green at 59 tests, `next build` clean.

**Also fixed: `/bookstore?q=` did nothing.** The `WebSite` `SearchAction` in `app/layout.tsx` advertises `/bookstore?q={search_term_string}` to Google as a sitelinks searchbox target, but `BookstorePage()` took no props and the search box was pure client state seeded to `""` — so `/bookstore?q=anything` rendered the unfiltered catalog and silently dropped the query. (This is also why Google had crawled the literal `{search_term_string}` URL.) `bookstore-grid.tsx` now seeds its search state from `?q=` after mount. Done in an effect rather than via `useSearchParams` deliberately: that hook would force a Suspense boundary at all three call sites and opt the page out of the static rendering its `revalidate = 1800` depends on.

## August 24, 2026 — Search Console indexing failures: retired subdomains were blocking their own redirects

Investigated two batches of Search Console failures, reported a few hours apart and with different causes.

The **first batch ("not indexed")** was entirely Next.js build artifacts under `/_next/static/` — JS chunks, one CSS file, woff2 fonts, no pages at all. The Page Indexing report lists every URL Google has crawled, including subresources fetched while rendering, so build assets land in the failure bucket as a matter of course. Two harmless groups:

- **Stale chunks on `www` (404).** Every Vercel deploy emits new content-hashed filenames and a new `?dpl=` deployment id; old chunks are purged once their deployment is superseded. Google crawled these while rendering a page and 404'd on recrawl. Expected, and explicitly not a ranking signal. New ones will keep appearing after every deploy.
- **Fonts that still return 200.** A woff2 binary has nothing indexable in it. Benign.

The **second batch ("blocked by robots.txt")** is where the real defect surfaced: alongside more `_next` assets it listed four genuine pages on `apbedford2.authorloft.com` — the site root, a blog post, a book detail page, and `/contact`.

**The bug.** `apbedford2` is a retired slug: `redirectIfRetiredSlug` in `src/lib/author-queries.ts` 308s every path on it to the author's current address, and that function's own comment states the intent — "accumulated search ranking transfers rather than being lost". But `src/app/api/internal/robots/route.ts` resolved hosts by `Author.slug` / `Author.customDomain` only and never consulted `AuthorSlugHistory`, so a retired slug found no live author and fell through to the blanket `Disallow: /` branch meant for unknown hosts. Googlebot was therefore forbidden from crawling the very host whose redirects were supposed to carry the ranking across — the 308s could never be seen, and the transfer was stranded. Search Console reported the whole subdomain as blocked.

The robots handler now checks `AuthorSlugHistory` when no live author matches and serves `Allow: /` for a retired slug whose author is still active. No `Sitemap:` line on that host — its `/sitemap.xml` 404s, and the author's live subdomain advertises the real one. A deactivated author, or a genuinely unknown host, still gets `Disallow: /`.

**Root cause confirmed against the live data**, not inferred. `AuthorSlugHistory` holds exactly one row platform-wide — `apbedford2` to `apbedford`, author active, created **2026-08-01 03:18:55**. The four blocked pages are dated Aug 1, 3, 9 and 18: every one on or after that timestamp. Before Aug 1 `apbedford2` was the live slug and served `Allow: /`; the moment it was retired it stopped matching a live author and started serving `Disallow: /`. One retired slug exists, so the blast radius was exactly this subdomain.

Verified on production after promotion: `apbedford2` robots serves `Allow: /` plus `Disallow: /api/` with no sitemap line, and all four URLs 308 to the same path on `apbedford.authorloft.com` with the final response returning 200 — no dead redirect targets.

**The `www` assets in the blocked batch are a separate, historical matter.** Nothing in the current platform robots.txt matches `/_next/` (the only Disallow rules are `/admin`, `/api/`, `/arc/`, `/auth/`, `/maintenance`, `/orders/`, `/super-admin`), and 20 consecutive fetches returned identical 200s with no variation — no precedence race is happening now. Those reports are dated Jun 26 to Jul 8, which brackets the robots instability recorded below on Jun 23: `cdd20d69` fixed intermittent robots 404s and warned the handler would otherwise start returning `Disallow: /`, and `30941cad` then reintroduced the duplicate `app/robots.ts` four days later. Google marks everything it crawls for roughly a day after reading a `Disallow: /` (or a 5xx) as blocked, and the label persists until recrawl. Which failure mode Google hit on each date cannot be reconstructed without June-era logs; what is verifiable is that the current state is correct and stable, and that the duplicate file that made the ambiguity possible is gone as of this change.

**What was deliberately not done:** blocking `/_next/` in robots.txt. It is the obvious-looking fix for the 404 noise and it would be actively harmful — Googlebot needs the JS and CSS to render pages, and the 404s themselves are harmless.

**Also removed: `src/app/robots.ts`.** Same stale-duplicate trap as `src/app/sitemap.ts` (deleted Aug 21). `/robots.txt` is a rewrite to `/api/internal/robots` in both `next.config.ts` and `proxy.ts`, so the App Router metadata route never served anything — confirmed against production, where the live body matches the internal handler and not `robots.ts`. Note this file had **already been deleted once**, in `cdd20d69`, and was silently reintroduced by `30941cad`; it drifted out of sync in the meantime, still listing `/login`, `/register` and friends that the real handler does not.

Covered by `src/__tests__/robots-retired-slug.test.ts` (6 cases: live author, retired slug, retired-but-deactivated, unknown subdomain, platform host, and the absent sitemap line). Pinned to the `node` test environment via a `@vitest-environment` docblock — as a jsdom file it cost ~30s of environment setup and starved the shared transform pipeline, which pushed the timing-sensitive Redis-fallback test past its timeout in the full run. Full suite green at 32 tests.

## August 21, 2026 — `npx vitest run` is reliable again (flaky login-rate-limit test)

`src/__tests__/login-rate-limit.test.ts` passed in isolation but timed out under a full-suite run, with the number of failures varying between runs — 1 in one run, 4 in another. Two independent causes, both fixed:

- **Worktree duplication.** Vitest's default globs were picking up `.claude/worktrees/*/src/__tests__/*`. Every Claude Code worktree is a full checkout, so each one contributed a second parallel copy of the entire suite — 9 test files where there should be 5. That contention is what pushed import-heavy tests past the 5s timeout, and why the failure count moved around depending on how many worktrees happened to exist. Excluded via `**/.claude/**` in `vitest.config.ts`.
- **Per-test module re-resolution.** `beforeEach(vi.resetModules())` plus a per-test `await import()` re-resolved a dependency graph that transitively pulled in `next/server` and the whole `redis` package — ~216ms of import cost wrapped around ~13ms of actual logic. The tests now import the limiter once at the top and isolate by using a distinct email per case (the limiter keys its buckets by email, so that's sufficient and far cheaper). First test went from ~250ms to 1–4ms. The fake-timer case also gained a `try/finally` so timers can't leak into whatever runs next in the worker.

Supporting change in `src/lib/rate-limit.ts`: `NextRequest` and `createClient` are now type-only imports and the `redis` client is loaded lazily inside `getRedisClient()`, so nothing that merely touches rate limiting drags Next's server runtime and all of redis into its graph. This composes with the same day's Redis hang fix — the lazy `import("redis")` still passes the bounded `socket` options.

No timeout was raised and nothing was skipped — the suite is genuinely faster, not more tolerant. Verified with 5 consecutive clean full-suite runs (5 files, 26 tests, green every time).

Diagnosed and fixed in a separate session working in its own worktree; merged here on top of the Redis fix.

## August 21, 2026 — Rate limiter hung forever when Redis was unreachable

Found by the session fixing the flaky rate-limit test, and independently reproduced here before acting on it — this one is a genuine production availability risk, not a test artifact.

`src/lib/rate-limit.ts` built its client with `createClient({ url })` and no socket options. node-redis retries indefinitely by default, so against an unreachable host **`await connect()` never settles**: the surrounding `catch` is unreachable, and the fallback the file's own comment promises ("falls back to in-memory") never runs. The request just hangs.

Measured rather than reasoned about — a probe test against the unmodified file times out at 8s; with the fix it passes:

```
UNFIXED  → Test timed out in 8000ms
FIXED    → passed
```

That mattered because `checkRateLimit` is not niche — **checkout, registration, forgot-password, Stripe subscribe, discount validation, and downloads** all route through it. A Redis outage would have hung revenue paths rather than degrading them.

Two changes, both in `getRedisClient()`:
- **Bounded connect**: `connectTimeout: 2000` plus a `reconnectStrategy` that returns an `Error` after 2 retries, so `connect()` rejects (~140ms) instead of retrying forever and the existing catch finally does its job.
- **Circuit breaker**: after a failed connect, Redis is skipped entirely for 30s. Without it every request re-pays the connect-and-retry cost while Redis is down, which on checkout is worse than just using the in-memory fallback the moment we know Redis is gone.

Deliberate tradeoff: a *transient* blip now falls back to in-memory after ~140ms rather than waiting out a reconnect. That's the correct trade for these routes — in-memory limiting is per-lambda and therefore looser, but looser rate limiting beats a hung checkout.

Covered by `src/__tests__/rate-limit-redis-fallback.test.ts` (3 tests: doesn't hang, still enforces the limit while degraded, breaker prevents repeated connect cost). Verified the tests genuinely fail without the fix, not just pass with it.

## August 21, 2026 — All 12 solution landing pages were missing from the real sitemap

Found during a post-promotion prod verification pass, not from a report — checking that `/author-courses` had reached the sitemap revealed that *none* of the solution landing pages were in it, and never had been.

**Cause: two sitemaps, and the maintained one was dead code.** `/sitemap.xml` is a rewrite to `src/app/api/internal/sitemap/route.ts` (`next.config.ts` `rewrites()`), so Next's conventional `src/app/sitemap.ts` never served a byte. The two had drifted into near-duplicates, and the dead one was the one that listed the solution pages — so every check of "is this page in the sitemap?" looked correct in the source while Google was served a sitemap without them. These are the pages built specifically to win search traffic, which made this the most expensive place for the gap to hide.

**Fix:** the live route now emits solution pages derived from `Object.keys(LANDING_PAGES)` rather than a hand-maintained list, so adding a landing page puts it in the sitemap automatically — the drift can't recur. Deleted `src/app/sitemap.ts` outright rather than syncing it, since a plausible-looking file that does nothing is what caused this. Updated `CLAUDE.md`, whose "update `src/app/sitemap.ts`" instruction was itself pointing at the dead file and had been quietly steering every past change into the wrong place.

Also verified in the same pass, all clean: prod build guardrails (23/23 required env vars set, no schema drift, all table grants present), the `PlatformSettings.demoAuthorId` column and its `ON DELETE SET NULL` FK present in the prod DB, 1800×200 with zero 5xx over three hours, and the only two runtime error groups both benign and pre-dating today (a next-auth `url.parse()` deprecation warning first seen June 17, one transient Resend blip).

## August 21, 2026 — Solutions dropdown: section headers were indistinguishable from links

Andy flagged that in the desktop Solutions mega-menu you can't tell the section headings ("Sell & Grow") from the actual links under them. Cause was literal: the group label and the links were set to the *same* color, `#93a0bc` — the only difference was 11px/uppercase/tracking, which isn't enough separation when both sit in the same muted tone.

The mobile menu already had the correct convention (`marketing-mobile-menu.tsx`: muted `#93a0bc` headers, bone `#f3ecdb` links hovering to gold) — the desktop dropdown was the outlier, so this is a consistency fix rather than a new visual idea. Links are now bone hovering to gold, headers stay muted and gain a hairline rule beneath them. Applied the same link treatment to the adjacent Resources dropdown, which had the same muted links (no header confusion there, being a flat list, but leaving it would have made the two neighbouring menus disagree).

## August 21, 2026 — Course-creator quick wins: marketing page, course JSON-LD, CSV categories

Three small, independent course-creator backlog items in one pass, picked for ROI-per-effort:

- **`/author-courses` marketing landing page.** Courses have shipped incrementally since June but had no page pitching them as a reason to sign up — the Solutions menu listed ten other capabilities and not this one. Built on the existing `LANDING_PAGES`/`LandingPage` pattern, so it's data not new components. Copy is written against what the feature actually does (module/lesson tree, external video embeds, per-lesson attachments, free-or-paid, discount codes, print export, Bookstore listing) rather than generic course-platform claims; the plan-tier FAQ answer was checked against the live `Plan` table (FREE 5 / STANDARD 20 / PREMIUM unlimited) instead of the marketing page's copy. Registered in all five nav/SEO registries plus the sitemap — the page is only as discoverable as the registry it's missing from.
- **Fixed the same double-suffix `<title>` bug on all 11 existing solution pages.** Found while adding the twelfth: every one rendered as "… | AuthorLoft | AuthorLoft", same root cause as the homepage fix earlier today (the root layout's `%s | AuthorLoft` template stacking on a `metaTitle` that already carried the suffix). Stripped the suffix from all 11 `metaTitle` values and moved it to the explicit `openGraph`/`twitter` titles, which don't run through the template. All 12 page files are now byte-identical boilerplate, verified by diff.
- **Courses in the Bookstore's structured data.** `/bookstore`'s `ItemList` only described `@type: Book`, so every listed course was invisible to search-engine rich results. Courses now continue the same list's position numbering with `provider`, `image`, and `aggregateRating`. `description` falls back to "An online course by {author}." rather than emitting an entity missing a field Google requires.
- **`Category` column in the course CSV importer.** Migrating creators previously had to hand-tag every imported course. Now auto-detected by header alias, split on `,`/`;`/`|`, unioned across a course's rows, de-duped case-insensitively, shown as chips in the wizard preview, and written as `CourseCategoryAssignment` rows. **Implemented as match-only, deliberately diverging from the backlog's "match-or-create like the Books importer"**: course categories are one shared, Super Admin-curated taxonomy (per the Aug 17 fix), so an importer minting new ones would re-fragment precisely what that fix consolidated. Unmatched names are skipped and named back to the author in the import warnings. The shipped CSV template gained the column, using real category names so it imports cleanly out of the box.

Added `src/__tests__/csv-import-courses.test.ts` (4 tests) covering header auto-detect, the full template's course tree, multi-value splitting with case-insensitive de-dupe, and the no-column case.

**Unrelated pre-existing issue found:** `src/__tests__/login-rate-limit.test.ts` is flaky under a full-suite run (passes alone; fails 1–4 tests with 5s timeouts when run alongside the others, count varying by run). Confirmed pre-existing by stashing all of today's work and reproducing it on a clean tree. Not touched here — flagged for its own fix.

## August 21, 2026 — Conversion audit fixes: hero image weight, broken title tag, unlabeled forms

Ran a live conversion/UX audit against production (DOM, network, console, and a11y-tree inspection — not a synthetic scan) and fixed everything actionable in one pass:

- **Homepage page weight cut from 8.7MB to ~1.1MB.** The five cycling hero background images (`public/hero-card-*.png`) were raw, uncompressed PNGs at 1–1.9MB each, all five downloaded on every load regardless of which was visible. Re-exported via `sharp` to WebP (1100px wide, quality 78) — same five images now total 259KB, a 96.6% reduction with no visible quality loss (they sit behind a dark scrim overlay in the hero). Old PNGs deleted; `rebrand-hero.tsx`'s `PAIN_CARDS` array now points at the `.webp` files.
- **Fixed the homepage `<title>` tag**, which was shipping as `"…| AuthorLoft | AuthorLoft"` in every browser tab and Google result — the root layout's `%s | AuthorLoft` template was double-appending onto a title that already had the suffix baked in. Also trimmed the meta description from 258 to 99 characters so it stops truncating mid-sentence in search results.
- **Every input/select/textarea across 9 form components now has a real `<label for>`/`id` pairing** — previously several forms (marketing contact, per-author contact form, newsletter signup modal, reader-magnet modal, admin support-request form, admin book-reviews editor) relied on placeholder text as the only "label," which screen readers announce instead of the real field name. Highest-impact ones: the newsletter signup modal and both contact forms, since those are the platform's core lead-capture points.
- **Fixed the contact form's "Inquiry type" dropdown**, which showed "Hello" and "AuthorLoft" as options — real inboxes, bad labels. Relabeled to "Say Hello" and "Other" directly in the `SupportEmail` table; also fixed "SignUp Inquiries" → "Sign-Up Inquiries" casing.
- **Google Ads conversion tracking was silently CSP-blocked** — the beacon domain `ad.doubleclick.net` wasn't in `connect-src` (only the script-host `googleads.g.doubleclick.net` was), so every conversion ping was failing with no visible error to anyone but the browser console. Added the missing domain to `next.config.ts`.

Not fixed, needs real content rather than a code change: the homepage's testimonials section renders correctly but has zero active entries, so it doesn't show at all. Adding 2–3 real author quotes via Super Admin → Settings → Testimonials is a five-minute follow-up whenever quotes are ready.

## August 21, 2026 — Homepage "See Demo" link is now super-admin configurable

The homepage hero's "See a demo author site" button and the footer's "Demo" link were hardcoded to `https://demo.authorloft.com`. Added a **Demo Site Link** picker (Super Admin → Settings → Marketing) that lets the super admin choose any existing author from a dropdown; both links resolve to that author's live URL (custom domain if set, otherwise their `slug.authorloft.com` subdomain) via the same `getAuthorBaseUrl()` helper used elsewhere. New `PlatformSettings.demoAuthorId` column (nullable FK to `Author`, `ON DELETE SET NULL` so a deleted author can't leave a dangling pointer) — migration applied directly to Supabase. Leaving the picker on "Default" preserves the original `demo.authorloft.com` behavior, so nothing changes until a super admin makes a selection.

## August 17, 2026 — Classic/Minimal parity closed out: last microcopy gap

Final piece of the same backlog item as today's earlier heading-scale and spacing fixes. Rather than guess at a broader copy rewrite, audited every remaining static string in both templates first. Most of it turned out fine: every section already personalizes with the author's name or first name (hero CTAs, newsletter, and now Featured Books), and a couple of things that read as "generic" on first glance — Classic's "About the Author" eyebrow, for instance — aren't actually behind Cinematic, which uses an equally plain "About" for the same spot. The one real gap, present in *both* templates identically, was the closing "Contact CTA" band: "Get in Touch" / "Inquiries, collaborations, and media welcome." was the only section in either template that never referenced the author by name. Retitled to "Get in Touch with {firstName}" in both; left the body line alone since nothing about it was actually dated.

This closes the type-scale/spacing/microcopy item from the Aug 16 audit. What's left from that day's backlog: the two aggregate-rating display gaps (homepage hero, book-page reviews) and the contact-form Subject dropdown trim — none blocking, none touched today.

## August 17, 2026 — Classic/Minimal parity: spacing and one microcopy gap

Continuing the same backlog item as the earlier heading-scale fix, same day. Found the identical "no responsive scaling" pattern in section padding: every Cinematic section pairs a base value with an `md:` step (`py-20 md:py-24`), while Classic and Minimal were flat (`py-16`, `py-12`, `py-10`) at every breakpoint — confirmed by grepping all three templates side by side rather than eyeballing it. Bumped each Classic/Minimal section one step, keeping the deliberately-quietest "Contact CTA" band on both templates the smallest bump on the page, preserving its place at the bottom of the existing hierarchy rather than flattening it.

Scoped microcopy narrowly rather than attempting a full copy pass in the same sitting: Classic's "Featured Books" section was the one place with neither the small eyebrow label every other Classic section has (About, Series, Newsletter all lead with one) nor any personalization, while the Newsletter section right below it already does both well ("Letters from {firstName}"). Added "{firstName}'s Latest" above it — same eyebrow+heading structure Minimal's own "Books" section already uses, so no new layout pattern, just reused one already proven in this codebase.

Broader microcopy across both templates, beyond this one gap, is still open — real per-template copy judgment, not something to rush through mechanically alongside a spacing pass.

## August 17, 2026 — Hero secondary CTA relabeled "Meet the Author"

Andy asked whether the hero's second button ("Learn More," linking to `/about`) was even needed on Classic, since the homepage already has an "About the Author" section right below it — felt redundant. Checked `/about` before answering rather than guessing: it's not the same content. The homepage teaser uses `shortBio`; `/about` uses the full `bio` field plus stats, credentials, achievement badges, and an optional Media Kit tab — real depth that isn't surfaced on the homepage at all. So the button stays, but the label was the actual problem: "Learn More" directly above a section titled "About the Author" reads like a duplicate promise. Relabeled to "Meet the Author" across all three `hero-banner.tsx` layouts (portrait, mobile, desktop) — which costs nothing new to invent, since it's already the eyebrow label sitting above the author's name in the same component's photo column.

## August 17, 2026 — Author-site design parity: nav background, book-card CTAs, heading scale

First three items off the Aug 16 design audit backlog. Nav-background clash traced to `homeTemplate`, not colour theme — every one of the 13 site themes already deliberately uses a dark `--nav-bg`, but Cinematic/Bold open on a dark hero so the sticky dark nav reads as one surface, while Classic/Minimal run light page bodies through nearly the whole scroll, so the same dark bar looks bolted onto the page once you scroll past the hero. Confirmed live on a Classic author before touching code: nav and hero both dark, everything after that white or a light accent tint. `nav.tsx` gained a `navTokens(dark)` helper (same pattern as the admin sidebar's dark-mode tokens), branching on `author.homeTemplate` (newly fetched in the author-site layout) — Cinematic/Bold unchanged, Classic/Minimal get a white nav with the same literal grays those templates already use elsewhere. Cart-badge circle switched from white (invisible on a white nav) to the author's accent colour, which reads on both variants.

Book-card CTA redundancy lived in the shared `/books` listing card (`book-card.tsx`), used identically by every template — the cover linked to the book's detail page and a separate "Learn More" button linked to the exact same page. Title is now clickable alongside the cover (the standard image+title pattern already proven in Cinematic's shelf grid) and the redundant button is gone; the buy-button row no longer renders empty when a book has no buy option set up yet.

Heading type scale: Classic's four section headings were a flat `text-2xl font-bold`, identical regardless of importance and static across every breakpoint. Bumped to `text-2xl sm:text-3xl font-extrabold tracking-tight` — the scale Bold already proved works for this platform. Minimal got the more conservative treatment: its code comments call the newsletter section "deliberately the most restrained of the four," and the Books → Series → About → Newsletter sizing is an intentional stepped hierarchy, not an oversight — flattening it to Classic's treatment would have overridden that on purpose. Kept its existing weights and relative order, added only the responsive scaling it was missing at each step, left the explicitly-quietest newsletter heading untouched.

Remaining from the same backlog item: spacing and personalized microcopy across Classic/Minimal (real per-template judgment calls, held for a dedicated pass) and the hero intro video/audio, which is a different category of work — new upload surface + player, not a styling pass.

## August 17, 2026 — Genres corrected to a shared platform list, not per-author

Follow-up to the fix below, same day: Andy caught that the fix had the ownership model backwards. Checking the live data confirmed it — all 12 genres and all 21 course categories in production belong to the same super admin account, and read as one deliberately curated taxonomy (Adult Fiction, Thriller, Romance, Technology... / Business & Marketing, Self-Publishing, Photography...), not any one author's personal catalog. `distinct_genre_authors` / `distinct_category_authors` both came back `1`. The earlier fix made genre/category *management* self-service per author, which would have let every author create their own private list instead of everyone sharing the one curated tree — the opposite of what the data showed was intended.

Reverted the self-service part: `/admin/genres` and `/admin/course-categories` (pages + APIs) are Super Admin-only again, list endpoints no longer filter by `authorId` at all (there's exactly one tree, not one per author), and both nav entries moved back to the Super Admin "Platform" sidebar group.

What stayed fixed, because it's the actual thing that mattered: every place an author *reads* the list — the book and course editors' genre/category pickers (`books/new`, `books/[id]/edit`, `courses/new`, `courses/[id]/edit`) — dropped their `where: { authorId }` filter, so every author now sees the same shared tree instead of an empty one. Three more call sites had the identical bug and needed the same fix: the newsletter admin page and CSV export (both resolve a subscriber's genre-interest ids to names) and the public `/api/newsletter/genres` endpoint that renders genre checkboxes on every author's newsletter signup modal — under the old per-author filter, every author except the super admin would have shown zero interest options to their readers. Also fixed the book CSV/Goodreads import wizard, which auto-creates an unmatched genre name from a row (kept, per product decision — an unmatched name still gets created, just added to the shared list now instead of a private one) — its existing-genre lookup was author-scoped too, so it could never actually match anything another author (i.e. anyone but the super admin) had already created. `sitemap.ts`'s genre query was already unscoped, independent evidence the shared-list design was the original intent throughout — only the management/picker pages had drifted from it.

## August 17, 2026 — Genre & Course Category management restored — was dead for every author

Andy asked where to set a book's genre and, testing in incognito as a regular author, couldn't find it. Tracing it found the admin genre picker on the book form was never reachable by any real author — `docs/FEATURE_MATRIX.md` had "Genre Management (tag books)" marked ✅ on every tier, and `feature-gates.ts` already had `/admin/genres` set to `FREE`, but the actual page and API were hard-gated to `isSuperAdmin` (`genres/page.tsx` redirected any non-super-admin straight to the dashboard; the API returned 403). The sidebar link only existed inside the Super Admin "Platform" group, never in the regular author nav.

`Genre` is an `authorId`-scoped model — same shape as `Series` — so this wasn't a "restrict to super admin" design choice, it contradicted the rest of the implementation: `prisma.genre.findMany({ where: { authorId } })` on the book form has always filtered to the current author's own rows, and no author could ever create one. Worse, even a super admin using the page wrote genres under their *own* `authorId` (`session.user.id`) rather than managing any other author's list, so it didn't function as a platform-wide tool either — and the GET handler had no `authorId` filter at all, returning every author's genres unscoped (latent, since the page was never populated with real multi-author data, but a real cross-tenant leak in the query as written).

`CourseCategory` had the identical bug, byte-for-byte — same `isSuperAdmin` gate, same missing `where: { authorId }`, same super-admin-writes-to-own-account flaw, also unreachable from the sidebar, feeding the equally-live category picker on the course form.

Fixed both: page components dropped the client-side `isSuperAdmin` redirect (the `(admin)` layout already enforces auth for every route, same as `/admin/series`); API routes swapped the `isSuperAdmin` check for `getAdminAuthorIdForApi()` — the same impersonation-aware helper every other admin API already uses — added a `where: { authorId }` filter to the list endpoints, and added an ownership check on update/delete-by-id (an author could otherwise edit or delete another author's genre by guessing its id) and on the parent-id supplied at create time. Moved both nav entries from the Super Admin "Platform" group into the regular Catalog group, next to Series and Courses respectively — visible to every author, and still visible to a super admin managing their own account or an impersonated author's, matching how every other admin page already behaves under impersonation.

## August 17, 2026 — Getting Started: one page listing everything a new author can set up

The pre-first-book onboarding modal and the dashboard's "Next Steps" card each track a handful of setup items (bio, first book, Stripe, direct-sale file) — useful as timed nudges, but neither is a place an author can go back to and see the *whole* picture of what's fillable on their site. Requested as a standalone reference: a full checklist covering every optional field, not just the ones the existing nudges already gate on.

New page at `/admin/getting-started`, pinned in the sidebar (and therefore in the command palette, which reads from the same nav data) right under Dashboard. Eight sections — Account, Profile & Branding, Your First Book/Course, Contact & Social, Get Paid, Site Address, Press & Media Kit, Search Engines — each item checked live against the author's actual data (bio, socials, Stripe Connect, custom domain, press fields, SEO verification codes, and per-book completeness via the existing `getBookCompletionSummary`), with an overall progress bar and a "Go" link straight to the admin page that owns each field. Creator-type aware: shows "Your First Book," "Your First Course," or both depending on what the author chose at signup, matching how the existing onboarding modal already branches.

Kept deliberately separate from the existing modal/Next Steps system rather than replacing it — those stay as timed, dismissible nudges; this is the durable reference they both now link to (`NextStepsCard` gained a footer link to it). No new fields, no schema changes — purely a read composed from `Author` and `Book` columns that already existed but had no single page surfacing all of them together.

## August 17, 2026 — Admin dark mode: text is actually readable

Andy reported that authors using dark mode in the admin see content "barely visible" in text areas and data-entry fields — dark grey on black. Tracing it found three distinct causes rather than one, all in the `[data-admin-theme="dark"]` block in `globals.css`, which works as a hand-maintained allowlist of Tailwind utilities.

**Nothing set a base text colour.** `body` declares `color: #111827` (near-black), so any admin element *without* an explicit `text-gray-*` class inherited it — every `<table className="w-full text-sm">` cell, every bare `<p className="font-medium">`, `<span>` and `<label>` — rendering near-black on the `#1f2937` card. This was the widest failure by far and no per-class override could have caught it. Fixed by setting `color: #e5e7eb` on the theme wrapper itself, which repairs every unclassed element at once while explicitly-classed elements still win through the existing `!important` rules. Audited the light-background elements first to confirm none rely on inherited dark text: `bg-gray-300`/`bg-gray-400` are toggle-switch tracks, skeleton bars, chart bars and colour swatches, all textless.

**The rich text editor was hardcoded to the light theme.** `.tiptap-editor .ProseMirror` set `color: #111827` and `.rich-content` set headings to `#111827` and `p`/`li` to `#374151`. The editor shell carries no background of its own, so it sat directly on the dark card — this was literally the dark-grey-on-black in the "text areas" of the report. Re-pointed under the dark scope, including two that would have broken the *other* way once the base colour landed: inline `code` sits on a light `#f3f4f6` chip (would have gone light-on-light) and `mark` keeps its yellow highlight (text pinned dark).

**Two mapped greys never met contrast.** `text-gray-400` → `#6b7280` measured **3.04:1** against the card, and it is the most-used class in the admin at 560 occurrences; `text-gray-300` → `#4b5563` was **1.94:1**; input placeholders **3.67:1**. Re-picked as a deliberate ramp rather than a straight inversion, keeping the 500 > 400 > 300 hierarchy visible while every step clears AA: `#b4bcc8` (7.67), `#9ca3af` (5.78), `#8b95a5` (4.85), placeholders `#9ca3af` (6.99).

Also added the utilities the allowlist had drifted past but admin actually uses — `emerald`, `violet`, `indigo`, `teal`, `rose` text/background/border, `divide-gray-50`, `text-yellow-700` — and fixed the newsletter preview's cream `#f7f4ed` featured-book block, whose title and blurb were already invisible in dark mode because the theme lightens the `text-gray-*` utilities they used; that block keeps a fixed light ground in both themes, so its two lines are now set inline instead. All ratios verified by computation, not by eye.

## August 16, 2026 — Page header bar: dark, high-contrast, still the author's colour

Andy flagged the header/title bar on the author sub-pages as washed out — light grey ground with white lettering, identical on every page. Measuring it showed the look was a genuine contrast failure rather than a taste question: `PageBanner` painted white text straight onto the author's raw accent, and **every live theme failed**. Brass `#c89b3c` gave 2.56:1 on the title and 1.81:1 on its 60%-opacity label; the PREMIUM grey `#b0b0b0` gave 2.17:1 and 1.63:1 — effectively invisible. That's 11 authors × 7 pages (About, Books, Contact, Blog, Courses, Flip Books, Specials).

The two options he raised — "darker palette" vs "standardise across themes" — turned out not to be in tension. A single rule, *deepen the accent until white text clears AAA*, applies uniformly to every theme while each author keeps their own hue, so the treatment is standard and the branding survives. Chosen over the alternative of flipping the text colour per accent (which left the brass bar bright gold, still washed out, and left indigo failing at 4.47:1), and over one fixed dark bar for everyone (which would have thrown away the author's colour on seven pages, cutting against the rest of the day's work).

Implementation: `adjustForContrast()` in `lib/color-contrast.ts` — the lightness-stepping core already backing `accentAsTextOn` — now also backs a new `accentAsSurface()`, since contrast is symmetric and making a colour readable *as* text is the same operation as deepening it to *carry* white text. `PageBanner` computes it internally, so all seven pages inherit the change without touching a single call site. Label opacity lifted `white/60` → `white/75` and subtitle `/65` → `/80`, which the darker ground now affords. Results: brass → `#6b531e` (title 7.29, label 4.94, subtitle 5.37), indigo → `#3438ed` (7.16 / 4.67 / 5.10), grey → `#595959` (7.00 / 4.82 / 5.21) — AAA on every title, AA on every secondary line.

## August 16, 2026 — Accent stays readable as text; ratings shown to readers, not just Google

Two more items off the author-public-pages audit.

**Accent-as-text now has a contrast floor.** Templates painted the author's raw accent directly as text on near-white surfaces (section eyebrows, series links, "About the Author" labels, credential pills) with no guard. Both *default* theme accents fail WCAG AA there: `classic-literary`'s brass `#c89b3c` at **2.56:1** and `modern-minimal`'s indigo `#6366f1` at **4.47:1** — so this was every live author, not an edge case. New `accentAsTextOn()` in `lib/color-contrast.ts` moves only lightness (hue and saturation preserved, so it still reads as the author's colour rather than a generic grey) and returns the accent untouched when it already passes. Applied via a single derived value per template rather than at 17 call sites, so future code can't quietly regress it: Classic and Minimal get one white-surface variant; Bold alternates dark and white sections so it carries `accentOnDark`/`accentOnLight`, referenced against `gray-900` (the harder of its two darks). Measured across all 11 live authors before shipping — 11 of 11 shift, brass → `#937129` at 4.53:1 being the most visible. Note the same accent remains fine as a *button surface* (that brass scores 7.38:1 with dark text via `readableTextOn`); it was only ever unusable as text, which is why a separate text variant is the right shape rather than changing the palettes.

**Book pages show their aggregate rating.** `/books/[slug]` was already computing an aggregate across editorial pull-quotes and approved reader feedback — and handing it to the JSON-LD `aggregateRating` for search engines, while showing the reader nothing. The number is now rendered under the byline (stars, the average to one decimal, and the count), rounded consistently with the same aggregation in `lib/bookstore.ts` that drives the catalogue cards. Only renders when real ratings exist, so a book with none shows nothing rather than an empty five stars. Corrects an audit finding that was itself wrong: the per-review stars were reported missing, but they were already there — the audit read the page through text extraction, which can't see SVG icons.

**Removed a fabricated trust signal.** The Cinematic hero's meta strip opened with a hardcoded `★★★★★` sourced from nothing — every author on that template displayed five gold stars whether or not a single reader had ever rated them. Deleted rather than left standing; the credential separator is now index-guarded so the first entry no longer starts with a stray divider, and the strip hides entirely when there are no credentials to show. Wiring a *real* aggregate into the homepage hero would need `getAuthorBooks` to carry feedback and `BookForTemplate` to expose it — logged in `FEATURE_BACKLOG.md` rather than bolted on here.

## August 16, 2026 — Hero honours the author's own accent colour

The audit batch below was promoted to prod and verified live; this fix followed immediately after, from something the promotion itself exposed.

`hero-banner.tsx` re-derived its accent from `getHeroColors(author.siteTheme)` — the *theme's* accent — while every template takes it from `author.accentColor`, which `(author-site)/[domain]/layout.tsx` resolves once via `resolveAccentColor()` and hands down. `resolveAccentColor()` is documented in `lib/themes.ts` as the effective accent "across the public site," with PREMIUM authors able to override the theme accent with a custom hex. The hero bypassing it meant **a PREMIUM author paying for a custom accent got a hero that ignored it**, while every section below honoured it — two different colours on one screen. Visible on `apbedford`: a coral hero "Buy Now" (nautical theme accent `#FF6F5E`) directly above a grey "Subscribe" button (his custom `#B0B0B0`).

The hero now reads `author.accentColor`; `bg` and the scenic backdrop stay theme-derived, which is correct — those belong to the theme. Blast radius checked against the DB before shipping rather than guessed: of 11 active authors, exactly one (apbedford) is PREMIUM *with* a custom accent set, so the other ten heroes render byte-identically — `resolveAccentColor()` already falls back to the theme accent for everyone else. Contrast checked in both roles too, and it improves rather than regresses: as text on the nautical background 4.51:1 → 5.67:1, and as a button surface 6.91:1 → 8.71:1 (both still auto-picking their label colour through `readableTextOn`).

## August 16, 2026 — Author public-pages audit: platform branding stops talking over the author

Design/UX audit of every page the platform generates on an author's behalf (home across all four templates, `/books`, `/books/[slug]`, `/about`, `/contact`), reviewed live against the Cinematic demo plus source. Two themes came out of it: the four templates aren't realized at the same level (Cinematic reads current, Classic/Minimal read like the platform's earlier design era), and the platform's own chrome kept outranking the author it exists to showcase. This entry covers the fixes shipped; the deferred items are in `docs/FEATURE_BACKLOG.md`.

- **Homepage CTA said "live," linked to a demo.** The marketing hero's "See a live author site" pointed at `demo.authorloft.com`, which announces itself with a "70% Demo" banner the moment it loads — the destination contradicted the button within a second of clicking. Relabeled to "See a demo author site."
- **Cinematic's newsletter form never subscribed anyone.** It submitted `GET /contact` — a redirect to the contact page dressed up as a signup. Wired it to the real per-author double opt-in (`/api/newsletter/subscribe`, the same endpoint the footer's `NewsletterModalButton` already used correctly) via a new `CinematicNewsletterForm` client component with proper loading/success/error states. Its copy was also hardcoded to `The Dispatch` / "Letters from the loft" — a pun on *AuthorLoft*, rendering on every author's own site regardless of who they were, right next to a correctly-personalized "Email {firstName}" button. Now reads "{firstName}'s Dispatch" / "Letters from {firstName}."
- **About page showed two contradictory stats.** "4 Books Published" and "12 Novels Published" rendered side by side on the page readers visit specifically to decide whether to trust an author: the auto book count was prepended unconditionally on top of the author's own `aboutStats` entries. Custom stats now fully replace the auto count — matching the precedence the `credentials` block six lines above already used. Also stops a "0 Books Published" tile rendering for an author with an empty catalog.
- **Hardcoded green overrode the author's accent colour.** `Login` (nav) and `Join AuthorLoft` (footer) rendered in a fixed `#22c55e` regardless of the author's chosen `accentColor`, putting a stray green control on every page of a site they'd deliberately branded. All three instances removed.
- **The footer led with an exit.** Column one — first in reading order, the only bordered button in the block — was "Join AuthorLoft," pointed at the platform's marketing site, sitting *above* the author's own newsletter signup. A reader who scrolled to the bottom of an author's site was invited first to go start a competing one. The author's newsletter now leads; AuthorLoft keeps the bottom-bar "Powered by" it already had on FREE plans.
- **`Login` left primary nav.** It rendered for every anonymous visitor — in practice almost entirely readers with no account and no reason to make one, competing with Books/About/Contact for attention. Moved to a small footer "Author login" link, deliberately built on `NEXT_PUBLIC_PLATFORM_DOMAIN` rather than a hardcoded `authorloft.com` (which the rest of the footer uses) so an author signing in from staging isn't bounced to the production login.

**Scope note:** the nav, footer, and About fixes above are global by construction — `AuthorNav`/`AuthorFooter` render once in `(author-site)/[domain]/layout.tsx`, which wraps every page of every author site, and About is a single dynamic route. Verified live on three independent authors (Anthony Bedford, Tina Williams, and the Victoria Chase demo), not just the demo.

**Follow-up (same day) — homepage newsletter section extended to all four templates.** The newsletter fix above only touched Cinematic, because Cinematic was the only template with a homepage newsletter section at all. Classic, Bold, and Minimal had none — those authors' only capture point was the footer's `NewsletterModalButton`. (Classic's own header comment had claimed a `→ Newsletter →` step in its section order since it was written; the code never had one.) Rather than copy Cinematic's form three more times, generalized it into a shared `NewsletterInlineForm` client component taking `tone` (light/dark), `rounded` (full/lg), and optional exact `inputBg`/`buttonTextColor` overrides — Cinematic now renders through it too (passing `NAVY_DEEP` to preserve its exact look), so all four share one subscribe implementation and can't drift. Each template supplies its own section chrome: Classic gets a two-column band between Series and Contact (finally matching its own comment), Bold a dark `gray-900` band before its Contact CTA, and Minimal a deliberately restrained single-column block at the bio's width reusing its accent-bar heading motif. Also extracted `isLightColor` out of `hero-banner.tsx` into a new `src/lib/color-contrast.ts` (with a `readableTextOn` helper) rather than adding a second copy — the shared form needs it to pick a readable button label against an arbitrary author accent, and this is the groundwork for the accent-as-text contrast guard still open in `FEATURE_BACKLOG.md`.

**Follow-up (same day) — fixed the button-text contrast rule itself.** Verifying the above on a real author's site caught the helper getting it wrong: Solomon Woytowich's brass accent `#C89B3C` scores 157.6 on the old YIQ lightness formula against a threshold of 160, so it fell on the "dark colour" side and got **white** button text at a 2.56:1 contrast ratio — WCAG AA needs 4.5:1, and dark text on that same gold scores 7.38:1. Mid-tone brand colours are exactly what authors pick, so that band is not an edge case. Replaced the threshold guess with a real measurement: `readableTextOn` now computes WCAG relative luminance and returns whichever of dark/light actually has more contrast against the background, and `hero-banner.tsx`'s two "Buy Now" call sites moved onto it as well (they had the identical bug, pre-existing — Solomon's hero button was failing the same way). Checked against seven real and representative accents: exactly one choice changes (the gold, 2.56 FAIL → 7.38 PASS), the other six are unchanged and passing. `isLightColor` stays exported for the genuinely different "does this read as light?" question, now documented as *not* for picking text colour. Note one accent still can't pass cleanly — a mid indigo `#6366F1` tops out at 4.47:1 against white, marginally under AA, with dark worse; no two-candidate helper can fix that, and it stays covered by the accent-contrast backlog item.

## August 16, 2026 — Direct Sales safety net, docx→epub image fix, clickable dashboard catalog

Three small fixes from live usage feedback:

- **Direct Sales can no longer go live without a file.** Every format except Print requires an uploaded file to actually be sellable, but the API let an item be marked Active with no file attached — buyers would hit a working buy button that failed at checkout. `PATCH /api/admin/books/[id]/direct-sales/[itemId]` now rejects activating a file-needing format with no file, and auto-deactivates an item if its file is removed while active. New items default to inactive until a file exists, and uploading a first file now auto-activates the item (respecting the existing paid-plan + Stripe-connected rules) so authors don't need a separate "now activate it" step. UI: the "no file yet" upload button switched from neutral gray to amber, and a "Missing file" badge shows on the item row itself so it's visible without opening the upload widget.
- **Fixed docx→epub Auto-Formatter crashing on manuscripts with embedded images.** Root cause: mammoth inlines embedded images as base64 `data:` URIs, but `epub-gen-memory` downloads every `<img src>` over HTTP to bundle it into the epub, and its bundled `node-fetch` throws `Only HTTP(S) protocols are supported` on a `data:` URI — failing the whole conversion job for any manuscript containing a photo/illustration. Fixed by supplying mammoth a custom `convertImage` that uploads each extracted image to Supabase Storage and points `src` at a short-lived signed URL instead of a data URI; the temporary per-image objects are deleted again once the epub is generated (success or failure) since they're only ever a fetch source, not a persisted asset. PDF upload was considered and deliberately not added — no page-break/heading signal to detect chapters from, so it would produce an unreliable single-blob epub.
- **Dashboard catalog rows are now clickable.** The Books/Courses/Bundles list on the admin Dashboard (`CatalogTabsCard`) rendered each row as a plain, unclickable div — had to go to the list page and find the item again to edit it. Rows now link straight to `/admin/{books,courses,bundles}/[id]/edit`.

**Follow-up (same day) — removed the "phantom" legacy direct-buy button.** A book's public page and book-card listings had a fallback "Buy — $X" button that appeared whenever a book had *no active* Direct Sales item but its `priceCents` field (labeled "Retail / Display Price" in the admin form — display-only, "shown on the public book page, leave blank to hide") was nonzero. That field was never meant to enable a purchase flow, so deactivating (or never creating) a Direct Sales item still left a real-looking buy button on the site, e.g. showing $14.99 while the actual eBook item was $4.99 and inactive. Worse, `/books/[slug]/buy` would silently *create* a new `BookDirectSaleItem` from that display price as a side effect of a plain page load if none existed — resurrecting exactly what the author had just turned off. Removed the fallback button from both `books/[slug]/page.tsx` and `book-card.tsx`, and removed the auto-provisioning from the `/buy` page — it now 404s if there's no real, active sale item. Buy buttons are driven solely by what's actually configured in Direct Sales (or a retailer link / external buy URL) going forward; `priceCents` stays purely a display price.

**Follow-up (same day) — Cinematic template now respects the Hero Image setting.** The Cinematic homepage template's portrait hero used `author.profileImageUrl` directly, ignoring the dedicated "Hero Photo" upload in Admin → Branding — Classic and Bold both get their hero image via the shared `HeroBanner` component's `heroImageUrl || profileImageUrl` precedent, but Cinematic has its own bespoke hero markup that never picked that up, so it silently fell back to the profile photo even when a different hero image was uploaded. Fixed `cinematic.tsx` to resolve the same `heroImageUrl || profileImageUrl` order for its top hero portrait only — the separate "About" section further down (present in Classic/Bold too) intentionally still shows the actual profile photo.

**Follow-up (same day) — Cinematic now respects "Show Hero Banner," and Appearance links to where Hero content actually lives.** Same class of bug as above: `author.showHeroBanner` was only checked by Classic and Bold (`author.showHeroBanner !== false && <HeroBanner .../>`) — Cinematic's hero section had no such check, so toggling the banner off in Branding did nothing on Cinematic. Wrapped Cinematic's hero `<section>` in the same check. Separately, Admin → Appearance's "Page Structure" picker (where authors choose Classic/Minimal/Bold/Cinematic) gave no indication that the hero photo/title/subtitle/featured-book fields live on a different page (Branding → Hero) — added an inline note with a direct `?tab=hero` deep link so authors land on the right settings instead of hunting for them.

**Follow-up (same day) — fixed Cinematic hero image cropping.** After the fix above surfaced a real Hero Photo for the first time, it was visibly cropped wrong — `object-top` anchors the crop to the top of the source image, which for a full-height portrait panel pushes the subject down and clips their face/chin. `HeroBanner` (Classic/Bold) hits the identical crop scenario and uses `object-center`; matched that for Cinematic's hero portrait.

**Follow-up (same day) — deploy retry note.** The first `dev` build for the phantom-buy-button fix failed on a transient Vercel/Turbopack error unrelated to the code (couldn't fetch Playfair Display from Google Fonts); the identical commit built cleanly on the feature-branch deployment moments earlier. An empty retry commit got silently skipped by the project's Ignored Build Step (no file diff), so this line exists to give the retry a real diff to build against.

## August 16, 2026 — Homepage copy + structure pass: consolidated redundant sections, honest founder-note treatment

Follow-up to the marketing-site audit below: reviewed the homepage as a UX/conversion pass and made two structural changes plus a copy rewrite.

- **Consolidated three sections making the same point into one.** Problem Strip (3 pain-point cards), Pillars ("One platform. Everything you own."), and the old-vs-new Comparison table were three separate sections in a row all restating the same "you don't own your readers/revenue today, you will with us" claim before any proof appeared. Merged into one `WhatChangesSection` — a single before/after table with three concrete rows (who gets paid, who owns your readers, how many tabs you need open) that folds in the strongest lines from all three.
- **Replaced the showcase/testimonial grid with a founder-note treatment.** After the audit removed the two seed-account testimonials, the "Real sites. Real authors." showcase grid and testimonial carousel were both rendering exactly one card in a layout built for several (the showcase eyebrow literally read "1 live author site"). Built a new `FounderNoteSection` — a single intentional block, sourced from Anthony's existing (unedited) DB testimonial and showcase entry, so it's honest about being early instead of a sparse-looking grid. Left `AuthorShowcaseSection`/`MidnightTestimonialsSection` components untouched (only unused on the homepage now) with a code comment to swap back once there are 2+ real independent customer testimonials. Andy later rewrote the founder-note testimonial himself with a more personal founder-story version — live immediately since the section reads straight from the DB.
- **Added a product-screenshot section** (`ProductPreviewSection`) — real screenshots (Andy's actual dashboard, theme picker, and his live author site), not mockups, sourced by having him upload them via the blog editor's cover-image field and pulling the resulting Supabase storage URLs. Placed between the "what changes" section and the founder note: rational case → visual proof it's a real product → proof a real person uses it daily.
- **Copy pass for a warmer, more direct voice**: hero headline/subheadline (`PlatformSettings`), hero primary CTA ("Start your business" → "Start free"), and the footer CTA. Also fixed a leftover "own everything you build — books, courses, or both" line in the footer CTA that had survived the earlier author-only positioning decision.

**Follow-up (same day) — de-AI'd the homepage copy.** Ran the actual copy through a structured audit and found a real pattern cluster: every section heading used the identical "Short fragment. Short fragment." template five times in a row down the page ("You wrote the book. They keep the reader." / "Not a mockup. This is the actual product." / "Grow your readership. Keep every reader." / "Start free. Scale when you're ready."), plus em dashes on nearly every subheading, the same "no X, no Y" tailing-negation construction reused three times, and "your X, your Y, your Z" anaphora repeated across four different spots. Rewrote the hero subheadline, `WhatChangesSection` copy, `ProductPreviewSection` heading/captions, the newsletter section, the pricing intro, the footer CTA, and the founding-offer fallback copy (`founding-offer.ts`) to vary sentence rhythm and cut the repeated constructions, without touching Anthony's own founder-note quote (his real words, left as-is) or the visual system (fonts/rounded corners/centered headers are a bigger site-wide decision, not folded into this pass).

**Second follow-up (same day) — tightened vertical spacing.** Andy flagged the homepage as feeling oversized/spacious at 100% zoom on a laptop. Every major section (`WhatChangesSection`, `ProductPreviewSection`, `FounderNoteSection`, `NewsletterMidSection`, the pricing section, `FooterCTA`) used 88–112px of top+bottom padding, and the hero forced `minHeight: 72vh` on top of that — roughly 900px of pure padding plus a hero eating over half the viewport before any real content. Reduced section padding to 64–80px, hero `minHeight` to 56vh, hero content-grid padding, and the header-to-content margins within each section, cutting an estimated 500px+ of accumulated whitespace off total page height.

**Third follow-up (same day) — Vault visual identity applied to the homepage.** This is the "visual system" pass the earlier copy follow-up explicitly deferred. Andy wanted to move the site away from a generic AI/template SaaS look (Playfair Display + Inter, navy/gold, pill buttons, centered headings — the current default look shared by a huge share of AI page-builder output). After reviewing several mocked-up directions, settled on **Vault**: a blue/gold identity (richer indigo `#16233d` instead of flat navy, livelier brass-gold `#d6a94a`), an italic Georgia display font for headlines in place of Playfair, 6px button radius in place of `rounded-full`/`borderRadius:999`, and left-aligned section headlines in place of centered ones. Landed as a new `src/components/marketing/vault-theme.ts` token module consumed by the homepage (`page.tsx`, `rebrand-hero.tsx`, plus the currently-unused `AuthorShowcaseSection`/`MidnightTestimonialsSection`/`MidnightPricingSection`) — badges, status chips, and the billing toggle switch intentionally kept their pill shape (a different UI convention than a CTA button). This work landed on `dev` concurrently with the section-consolidation pass above; reconciled by taking that work's content/structure as-is and reapplying only the token changes on top, so nothing from either pass was lost. Scoped to the homepage only — per-author site themes (`src/lib/themes.ts`) and `globals.css` tokens are untouched, and other marketing pages (pricing, features, etc.) still use the old look pending a follow-up pass. See `memory/project_visual_identity_vault.md` for the full decision record.

## August 16, 2026 — Marketing-site audit: fixed pricing/feature contradictions, ToS typo, founder testimonial disclosure

Ran a manual audit of the homepage, pricing, features, and bookstore pages and fixed the confirmed issues:

- **Stale $79.99 Premium price** — the real price is $59.99/mo (confirmed against the live `Plan` table), but `$79.99` was still hardcoded in the pricing page's meta/OG/Twitter descriptions, the features page's JSON-LD `Offer`, four FAQ answers in `landing-page-data.tsx`, `llms-full.txt`, and the welcome-email default template (`welcome-email-panel.tsx` + `mailer.ts`, which also wrongly said "Unlimited books" under the Standard plan instead of Premium). All now read $59.99 for Premium, and the welcome-email template correctly attributes unlimited books to Premium and "up to 20" to Standard.
- **Standard book-limit fallback mismatch** — `pricing/page.tsx`'s comparison table used a dormant fallback of 25 vs. the features page's 20; corrected to 20 to match the live plan limit and the features page.
- **Reader Analytics row always showed ✓ for every tier**, contradicting the FAQ ("Standard and Premium only, not Free"). Traced this to the underlying `Plan.analyticsEnabled` flag being inverted in the DB (FREE=true, STANDARD=false) — corrected to FREE=false/STANDARD=true/PREMIUM=true, and made the Features page row conditional on it like every other differentiated row.
- **Terms of Service misspelled "ArthorLoft"** (10 occurrences) in the DB-stored `PlatformSettings.termsContent` — corrected via direct update.
- **Founder testimonial not visually disclosed** — Anthony Bedford's testimonial ("I am the Owner of AuthorLoft") discloses this in the quote body but sat identically styled to two other "real author" testimonials. His `authorRole` byline (rendered directly under his name in the carousel) now reads "Thriller Author · AuthorLoft Founder" so it's visible without reading the full quote.
- **Split books/courses positioning** — the homepage H1 and hero subheadline (DB-stored in `PlatformSettings`) pitched "Your Books. Your Courses. Your Career." while every other page (title/meta, footer, testimonials, bookstore) was 100% author-focused with no course-creator proof. Per decision, committed the whole homepage to the author-only framing: updated the hero headline/subheadline to match, and removed the unsupported "For Course Creators" pain/solution card from the rotating hero carousel (`rebrand-hero.tsx`).

**Follow-up (same day) — deeper pass found two more serious issues:**

- **A "real author" showcase card and testimonial were demo/seed content.** The `Author` record behind "Victoria Chase — NYT Bestselling Author" had id `demo_author_victoria`, email `demo@authorloft.com`, and a fabricated bestseller bio — it's the platform's own `demo.authorloft.com` template account, not a customer, but had `showInShowcase: true` and a matching `Testimonial` row, so it sat in the "Real sites. Real authors." section indistinguishable from genuine customers. Set `showInShowcase = false` and deactivated the testimonial. (Combined with the founder-testimonial finding above, only one of the original three homepage "real author" proof points — Tina Williams — was an unaffiliated, verifiable customer; now the showcase only shows real ones.)
- **Direct sales were actually charged a 10% platform fee, contradicting "Zero platform fees" / "you keep 100%" claims sitewide.** `checkout/route.ts` computed `application_fee_amount` from `PLATFORM_FEE_PERCENT`, defaulting to `"10"` when unset — a real, live Stripe Connect fee on every book/course sale, not a copy bug. Confirmed with Andy that 0% is the intended model; changed the default to `"0"` in both checkout code paths and updated `scripts/required-env.json`'s description accordingly. **Note:** if `PLATFORM_FEE_PERCENT` is explicitly set to a nonzero value in Vercel's environment variables (as opposed to relying on the code default), that override still needs to be cleared/zeroed in the dashboard for this to take effect in production — not something checkable or fixable from a code change alone.
- Also fixed while in the FAQ data: a badly-punctuated question ("Is AuthorLoft Free" → "Is AuthorLoft free?"), an awkwardly-worded AI-ethics question, a stale "up to 25 books" Standard-plan answer (→ 20) with typos ("upto", "tarting"), a leftover placeholder-style "*limitation may apply*" note, a "delete your plan, or e can do that" typo, and a missing excerpt on the "SEO vs. GEO vs. AEO" blog post.
- **"No 'powered by' badges" claim didn't match the product** — `author-site/footer.tsx` rendered a "Powered by AuthorLoft" badge unconditionally on every site regardless of plan. Per decision, gated it: now shown only on Free-plan sites, removed on Standard/Premium (`showPoweredBy` derived from `plan.tier`). Reworded the Features-page claim to describe this correctly and added an explicit "Powered by AuthorLoft" Footer Badge row to the feature-comparison table so the claim is directly checkable.

**Second follow-up (same day) — verification pass turned up a third seed account in the "real authors" proof:**

- **"Tina Williams" was also a seed/test account, not a real customer.** Her `Author` record uses `andybedford62+tw@gmail.com` — a Gmail alias of the founder's own address, and the only other account in the database tied to that address besides `apbedford`. Confirmed with Andy this is a seed account, not a real author. Set `showInShowcase = false` and deactivated her testimonial, same treatment as Victoria Chase. **Net effect: the homepage "Real sites. Real authors." section and testimonial carousel now show only Anthony Bedford (the disclosed founder) — there is currently no independent, third-party social proof on the homepage.** Getting real customer testimonials/showcase sites is now a real (non-copy) gap worth prioritizing separately.
- Confirmed via Vercel deployment history that production (`authorloft.com`) is still serving the pre-audit commit (`83c6e84`) — none of this session's code fixes (pricing/feature-matrix text, footer badge gating, the checkout platform-fee default) are live yet, only the direct DB writes (testimonials, showcase, ToS, FAQ, hero copy) are, since those apply immediately regardless of deploy state. **The checkout code still defaults to charging a 10% fee in production right now** until the `dev` branch is promoted (or Vercel's `PLATFORM_FEE_PERCENT` is confirmed/set to 0 directly).
- Read `/compare/[bookfunnel|storyorigin|tertulia|quilltips]` source (`src/lib/comparison-data.tsx`) directly — no sourcing, dates, or citations on any competitor claim (worse than the pricing-page table, which at least has an "as of June 2026" line), though the comparisons are less one-sided than that table (each competitor gets several honest "them: yes" rows for their real specialty). Flagged, not changed — verifying competitor claims (e.g. "Quilltips Plus at $4.99/mo") requires external fetches this session's egress policy blocks.
- Confirmed production caught up: Andy promoted `dev` to prod (deploy `dpl_HisABUJmT1Zny8PWdmirgHcvfAS8`, commit `2ab341a`) and added `PLATFORM_FEE_PERCENT=0` to Vercel — checkout fee is now genuinely 0% live, not just in code.

**Third follow-up (same day) — backlink audit of blog/news/guide content:**

Extracted every `href` from `PlatformPost` (blog + news), `Guide`, and `HomepageFaq` content via SQL and cross-referenced internal links against real slugs/routes. All `/guides/...` and `/blog/...` links (relative and absolute) check out clean. One real broken backlink found: `Guide.relatedSlugsJson` for `what-is-an-author-affiliate-program` referenced a nonexistent slug `book-affiliate-programs-let-fans-sell` — the related-posts query silently drops unmatched slugs (no dead link rendered, just one missing "related article" card), so low severity, but corrected to the actual post `set-up-an-affiliate-program-for-your-books`.

Also surfaced a cluster of low-quality external links concentrated in the same content already flagged as AI-generated filler (the Nook FAQ / blog post): a Bing *search-results* URL used in place of a direct link, and three domains written with unusual capitalization + `http://` instead of `https://` (`WordPress.org`, `Schema.org`, `Send.j.se`) — `Send.j.se` in particular reads as a possibly fabricated/unreliable citation. Reachability can't be verified from this session (outbound web access is blocked entirely), so left the three "check these yourself" links (`Send.j.se`, the Barnes & Noble help-center deep link, the Amazon help-center deep link — all in the Nook blog post + its duplicate FAQ answer) for Andy to verify in a browser. Fixed everything not requiring live verification: `author-needs-a-website-in-2026`'s `WordPress.org` link → `https://wordpress.org` (and its own `http://www.authorloft.com` link → `https://www.authorloft.com`), `author-website-seo-quick-wins`'s `Schema.org` link → `https://schema.org`, and the Bing-search-results link in `how-to-download-an-epub-file-and-upload-it-to-your-kindle` replaced with a direct link to `https://www.amazon.com/sendtokindle`.

## August 11, 2026 — Discount codes now work on Bundles and Courses (and a real bundle-checkout bug fix)

Extended `DiscountCode` past books: new `DiscountCodeBundle`/`DiscountCodeCourse` join tables mirror the existing `DiscountCodeBook` pattern (empty list = applies to all of that type — same semantics as books, so every existing code now also applies to all of an author's bundles/courses by default). `/admin/discount-codes` gained bundle/course checkbox sections alongside the book one, and the list table's "Books" column became a single "Applies to" summary across all three.

**Bug fix in the same pass:** bundle checkout already accepted a `discountCode` and resolved it, but then silently discarded the result — `itemDiscount` was hardcoded to `0` and the charged total came straight from the bundle's list price, so a discount code could be "applied" with zero effect and no error. Fixed in `src/app/api/checkout/route.ts`. Course checkout had no discount-code handling at all before this (net-new). Both webhook blocks (`bundle_purchase`, `course_purchase`) now increment `DiscountCode.usesCount` on completion, matching `book_purchase`; the bundle buyer-confirmation email now shows the real discount instead of a hardcoded `$0`, and the course purchase emails (buyer + author) now reflect the actual charged price instead of always showing the course's sticker price.

New shared `DiscountCodeInput` component (`src/components/author-site/discount-code-input.tsx`) replaces duplicated code-entry logic in `buy-section.tsx`/`cart-drawer.tsx` and is now also wired into the bundle and course buy buttons.

**Follow-up (same day):** Andy reviewed and flagged the admin create/edit form and list table as not intuitive — adding bundle/course support had stacked three near-identical "restrict to specific X" checkbox lists on top of each other, and the table's "Applies to" column had become a comma-joined sentence. Redesigned `/admin/discount-codes`: the create form is now a 3-step wizard (Basics → Applies to → Review & create) using a new shared `WizardSteps` component (extracted from the existing CSV import wizards' step-indicator pattern, now used a 3rd time); the three checkbox lists were replaced everywhere (create + edit modal) by one shared `DiscountScopePicker` — a clear "Applies to everything" vs. "Restrict to specific items" choice, with book/bundle/course tabs only appearing once restricting is chosen. The list table's "Applies to" column now renders scannable pills (a single green "Everything" pill when unrestricted, or just the restricted-type pills otherwise) instead of a text sentence. Added plain-language intro copy and two new step-level `HelpTip` tooltips (`discount-codes-basics`, `discount-codes-applies-to`).

Promoted to production August 11, 2026 (same day).

## August 10, 2026 — Media Kit merged into the About page as a tab

Andy asked to move Media Kit off its own nav item and onto the About page as a tab, following the same pattern as the earlier Books/Bundles merge. `MediaKitContent` extracted from the old standalone `/media-kit` page (unchanged markup, just parameterized instead of reading `author` directly); `AboutMediaKitTabs` is a new client tab switcher (mirrors `BooksBundlesTabs`) that renders About plainly with no tab UI when Media Kit isn't available — same "no dead tab" rule as Bundles. `/about` now accepts `?tab=media-kit` for deep-linking; `/media-kit` redirects there instead of rendering its own page. Gating unchanged: still requires `mediaKitEnabled` (plan) *and* `navShowMediaKit` (owner's toggle), just gating a tab now instead of a nav link. Updated the admin nav-settings description, the "Your Site Pages" card (`site-pages.ts`), and the admin Media Kit editor's "View public page" link to point at the new location.

**Also fixed while in the area:** the footer's "Bundles" quick link was never cleaned up when Bundles moved into Books tabs during the earlier merge — `nav.tsx` (main nav) had the link fully removed, but `footer.tsx` still pushed a `Bundles` entry pointing at the old `/bundles` URL (harmless since that still redirects, but inconsistent with the main nav). Removed it from the footer too, and made sure Media Kit's footer entry was removed the same way from the start rather than repeating the gap.

## August 10, 2026 — Reuse a prior newsletter instead of rebuilding from scratch

Andy asked whether authors have to fully regenerate a newsletter every time — checked the composer and confirmed yes: `subject`/`htmlBody`/category targeting/block toggles all start blank every session, and `Campaign` only ever persisted the subject and delivery counts, not the actual content. Added `Campaign.body`/`categoryFilter`/`includeBooks`/`includeReview`/`specialId` (persisted on send) and a **Reuse** button on each History tab row that loads that exact past campaign back into the composer as an editable starting point. Campaigns sent before this shipped show `—` instead of a broken Reuse link, since they have nothing saved to load. Chose this over a separate named-template system since most authors reusing a newsletter are really just tweaking last month's version, not switching between distinct saved layouts.

**Follow-up fix (same day):** Andy verified on staging and reported the newest send still showed `—` instead of Reuse. Root cause: the History tab's local `campaigns` state is seeded once via `useState(initialCampaigns)` and never resyncs when `router.refresh()` re-fetches the server component, so the post-send optimistic row — which only carried `subject`/`sentAt`/delivery counts — stuck around all session with no `body`, even though the DB row was saved correctly. Fixed by including `body`/`categoryFilter`/`includeBooks`/`includeReview`/`specialId` in the optimistic entry too, sourced from the same compose-form state that was just sent.

## August 10, 2026 — Codebase-wide email-bombing audit, 3 more routes fixed

Andy asked for a full review of every email-sending path for DoS/email-bombing risk after the newsletter cooldown fix. Traced all 22 exported `mailer.ts` functions to their callers. Cron- and Stripe-webhook-triggered emails aren't attacker-triggerable (webhook requires a valid signature, cron isn't request-driven). Several public routes already rate-limited correctly **by email** (`orders/resend`, `courses/resend-access`, `auth/resend-verification-public`) — bypass-proof against IP rotation by design.

Found and fixed 3 that weren't: **`auth/forgot-password`** (rate-limited by IP only — a rotating-IP attacker could bomb one victim's inbox with password-reset emails, the most sensitive case since it's alarming and phishing-adjacent), **`downloads/unlock`** (same IP-only gap), and **`author/reader-magnet`** (keyed by `${ip}:${email}`, which looks per-email but isn't — a new IP resets the counter for the same target). All three now have an email-keyed cooldown (5 min) independent of IP: `Author.passwordResetLastSentAt` (new column) for forgot-password, and the existing `DownloadLead`/`BookMagnetLead` tables (already logging every attempt) reused for the other two rather than adding new columns. `forgot-password`'s response stays identical either way, preserving the existing anti-enumeration behavior.

## August 10, 2026 — Resend cooldown on both double opt-in confirmation emails

Andy flagged a real gap: confirmed subscribers already got "already subscribed" silently (no repeat email), but an *unconfirmed* email had no such protection — every resubmission (the same person retrying, or someone else entering that address maliciously) regenerated a token and fired a fresh confirmation email, with only a coarse 10-req/hour-per-IP rate limiter behind it. Added `PlatformSubscriber.lastConfirmationSentAt` / `Subscriber.lastConfirmationSentAt` and a 5-minute resend cooldown to both `/api/news/subscribe` and `/api/newsletter/subscribe` — within the cooldown window, the record still updates (name/prefs) but no email goes out.

## August 10, 2026 — Author-site newsletter signups now double opt-in too

Follow-up to the same-day AuthorLoft News double opt-in: Andy asked whether author-level newsletter signups (each author's own `Subscriber` list, via the `NewsletterModal` on author sites) needed the same treatment. Checked first — every author's newsletter send goes out from the same shared `noreply@authorloft.com` address (just a different display name per author), so an unconfirmed/dirty list on one author's site risks deliverability for every other author on the platform, not just that one. `POST /api/newsletter/subscribe` now issues a `confirmToken` and sends an author-branded confirmation email (`sendAuthorNewsletterConfirmationEmail`, from `"${authorName} via AuthorLoft"` to match what the real newsletter will look like later) instead of auto-setting `isConfirmed: true`; new `GET /api/newsletter/confirm` flips it and links back to the author's own site. The newsletter send route already filtered `isConfirmed: true` before this — it was just always true, so this is a real behavioral change, not cosmetic. Deliberately scoped to the direct opt-in modal only: purchase-triggered and reader-magnet `Subscriber` captures stay auto-confirmed since those already carry implicit verification (a paid transaction, or a click-to-download link).

## August 10, 2026 — Backlog Tier 2 batch: dashboard catalog tabs, double opt-in, unified bookstore, newsletter analytics, course ratings

Five items from the ranked backlog pass, done in order, staged together (not pushed to prod individually):

- **Admin dashboard: Courses/Bundles alongside Books** — `CatalogTabsCard` (`src/components/admin/catalog-tabs-card.tsx`), a Books | Courses | Bundles tab switcher controlling the whole content area (stat count in the tab label + list below), replacing an earlier same-day attempt that stacked three separate panels — reworked after feedback that stacking read as mixed together rather than distinct. Courses/Bundles tabs only appear when the plan enables them.
- **AuthorLoft News double opt-in** — `POST /api/news/subscribe` now sends a confirmation email (`sendNewsSubscriptionConfirmationEmail`); new `GET /api/news/confirm` flips `PlatformSubscriber.isConfirmed`. Also unblocks the existing "email subscribers on News post publish" feature, which filters `isConfirmed: true` and had nothing to send to since it shipped.
- **Bookstore: unified Books/Courses tabs** — `BookstoreCatalogTabs` wraps the existing `BookstoreGrid`/`BookstoreCourseGrid` under one Books | Courses type switcher; each keeps its own facet filters (genre/format/price for books, category for courses).
- **Newsletter open/click analytics** — new `CampaignSendLog` table (one row per successfully-sent recipient, keyed by Resend's email id) populated via a new `POST /api/webhooks/resend` consuming Resend's native `email.opened`/`email.clicked` webhooks (Svix-signed, verified manually via `crypto` rather than adding the `svix` package). History tab gained Opened/Clicked columns. Requires manual Resend dashboard setup — enable Open+Click Tracking on the sending domain, subscribe a webhook to those two events, set `RESEND_WEBHOOK_SECRET` — before it records anything; sending itself is unaffected either way.
- **Course ratings** — new `CourseFeedback` model (reuses `BookFeedbackStatus`), public submission route, admin moderation merged into the existing `/admin/feedback` page (now shows books and courses in one queue), "What Students Are Saying" + a rating form on the course detail page, and star display on bookstore course cards once a course has at least one approved rating.

## August 9, 2026 — Bundle purchases now capture the buyer as a subscriber

`bundle_purchase` Stripe webhook block never upserted a `Subscriber` for the buyer, unlike `book_purchase` and `course_purchase` — flagged during today's backlog verification pass. Fixed by mirroring the existing pattern (`src/app/api/stripe/webhook/route.ts`); also had to add `author.id` to the `fullItems` select, which the existing bundle query was missing.

## August 9, 2026 — `main`/`dev` sync (PR #138) confirms months of backlog already live in prod

Audit triggered by "did Course Creator actually make it to prod?" turned up a much bigger finding: `main` had drifted 26 commits behind `dev` (stale scaffolding, one real fix already present in `dev`), so `main` no longer reflected reality. Vercel's **Production** environment tracks `main` (confirmed in Settings → Environments), while `dev`-branch builds have been getting to production the whole time via manual **Promote to Production** in the Vercel dashboard — a legitimate, intentional part of the documented dev → staging → prod workflow, not a misconfiguration. The result: production has actually been current with `dev` all along, but `main` itself (and this changelog) didn't reflect it.

- Merged `dev` into `main` via [PR #138](https://github.com/andybedford62-AI/authorloft/pull/138) (merge commit `1f479768`) instead of a force-push, so no history was rewritten.
- Verified via Vercel deployment history: the current production deployment is built from that exact merge commit, and prior `dev` commits going back months all show `action: "promote"` to production.
- **Consequence:** every changelog entry previously marked "not yet promoted to prod" (18 entries, June 14 – Aug 8) is now confirmed live in production, including all of the Course Creator work (CSV import, categories, onboarding fork, FREE-tier enablement, bookstore listing) and self-serve custom domains. Tags updated below to reflect this.

## August 9, 2026 — Founding Member designation

Manual (non-metric) status for early authors, distinct from the existing achievement-badge system (`BadgeDefinition`, auto-calculated from books/revenue/reviews thresholds) — this is Super-Admin-awarded, not earned.

- Schema: `Author.isFoundingMember` (boolean) + `Author.foundingMemberSince` (timestamp, set/cleared automatically when the flag toggles).
- **Super Admin → All Authors** — star icon in the row actions toggles status instantly; a gold "Founding" pill shows next to the author's name when active.
- **Super Admin → author detail → Account Flags** — same toggle, instant PATCH (no Save needed), matching the existing `hideNextStepsChecklist` pattern.
- **Public badge** — gold "Founding Member" pill on the author's own About page (`/about`), shown near their name/tagline, separate from the achievements row.
- **Dashboard badge** — small gold pill under "Your Site" in the author's own admin sidebar.
- Also added the 6-email onboarding sequence (Day 0/1/3A/3B/7/14) as `BroadcastTemplate` rows, selectable from Super Admin → Mass Email.
- Showcase/directory page for founding members held for later — this ships the flag + both badges only.

## August 8, 2026 — Self-serve custom domains (bring your own)

Repo audit found `Author.customDomain` and hostname-based routing already existed, but the only way to actually set it was a super-admin manually editing the field *and* separately adding the domain in the Vercel dashboard by hand — no author-facing UI, no Vercel API integration, no verification flow. Built the missing half:

- **`src/lib/vercel-domains.ts`** — thin client over Vercel's Domains API (`addDomain`, `getDomainStatus`, `removeDomain`), scoped to `VERCEL_PROJECT_ID` (+ optional `VERCEL_TEAM_ID`).
- **`/api/admin/settings/custom-domain`** (GET/POST/DELETE) — plan-gated (Standard/Premium, via the existing `canUseFeature`), rate-limited, validates domain format, registers with Vercel, and stores status (`PENDING`/`VERIFIED`/`ERROR`) + the DNS record to show. A `?refresh=1` GET re-polls Vercel for both ownership verification and live DNS configuration.
- **Admin → Settings → Custom Domain card** — self-serve: type a domain, get the exact DNS record to add, check status on demand, and **unlink** at any time — unlinking just clears `Author.customDomain`, which every author-lookup query and the routing middleware already fall back to `slug` for, so reverting to the subdomain needed no extra code.
- Schema: added `customDomainStatus`, `customDomainVerification` (cached DNS records), `customDomainAddedAt` to `Author`.
- Scope: bring-your-own-domain only — no domain purchasing/registrar integration (author still buys the domain themselves elsewhere, e.g. Namecheap/GoDaddy).
- `VERCEL_API_TOKEN`, `VERCEL_PROJECT_ID`, and `VERCEL_TEAM_ID` (this project is team-scoped) are all configured in Vercel across Production, Preview, and Development — confirmed via build `[required-env]` logs rather than ever viewing the values directly. Took three rounds to get right: the token/project ID landed first, then team ID was set on Production only (missed on Preview, which is what staging actually runs), then corrected.
- **Verified working on staging** — linked a real test domain (`test-example-checkme.com`) through the live UI: came back "Pending DNS" with the correct DNS record (A → `76.76.21.21` for an apex domain), confirming the Vercel API round-trip actually works, not just that the UI renders.
- **Promoted to prod Aug 9, 2026** — confirmed live via the `main`/`dev` sync (PR #138) and current production deployment.

## August 8, 2026 — Security hardening sweep + branch cleanup

Repo audit surfaced a security-fix branch (`claude/authorloft-project-access-v6ufnd`, May 2026) that never got merged. Its diff was 3 months stale against current `dev` — a raw merge would have reverted since-added features (pre-order fields, bookstore listing limits, www-canonicalization/sitemap routing in `proxy.ts`). Re-applied the still-relevant fixes by hand instead of merging:

- **Stored XSS** — author media-kit "Press Biography" was rendered via `dangerouslySetInnerHTML` with zero sanitization; now runs through `sanitize()` like every other rich-text field in the app.
- **SSRF** — media-kit image download proxy checked `url.startsWith(allowedOrigin)`, which a lookalike host (`https://<ref>.supabase.co.evil.com`) can pass; now compares full parsed `URL.origin`.
- **Abuse/spam hardening** — added rate limiting + input validation (length caps, email/discount-code format checks) to `/api/auth/request-access` and `/api/checkout/validate-discount` (previously unlimited, discount codes were brute-forceable); added length caps to `/api/marketing/contact` and `/api/newsletter/subscribe`.
- **DoS** — `proxy.ts` now rejects JSON bodies over 2MB before they reach route handlers.
- Also audited: `feature/arc-management` (May 2026, unmerged) turned out to be an abandoned early prototype of ARC — the feature actually shipped later through a different, more complete implementation already live on `dev`/staging (see May 20 entry below), but had never been promoted to prod. Promoted today — ARC is now live in production. Branch deleted as obsolete. Pruned 20 other stale branches (mix of already-merged session branches and one deliberately-abandoned rebrand attempt) to get every branch back in sync with `dev`.

## August 8, 2026 — Author-site nav: Login for visitors, Join moved to footer

The top nav's "Join AuthorLoft" CTA only made sense for logged-out marketing traffic, but it showed to any non-owner — including the author themselves before they'd logged in, with no way to reach their own site's admin without going through the main authorloft.com landing page first. Swapped it: nav now shows a **Login** link (→ platform `/login`) whenever nobody's signed in; "Join AuthorLoft" moved to the footer's brand column instead, next to the AuthorLoft.com logo/description where it's a better fit as a passive CTA rather than a nav-level action.

## August 7, 2026 — Course CSV bulk import (Phase 1, admin only)

One-row-per-lesson CSV import at `/admin/courses/import`, mirroring the Books importer's shape (papaparse, alias-based column auto-detect, downloadable template):

- `src/lib/csv-import-courses.ts` — field defs, alias detection, and `groupRowsIntoCourses()` (flat lesson rows → nested Course → Module → Lesson tree, since a course is a 3-level structure unlike a flat book row).
- `CourseImportWizard` — same 4-step upload/map/preview/results flow as books, with a nested tree preview instead of a flat table.
- `POST /api/admin/courses/import` — plan-limit slicing (via `maxCourses`), duplicate-title dedup with a `(2)`/`(3)` suffix (courses always import as drafts, so re-importing a CSV creates a reviewable copy rather than erroring), and mirrors the `navShowCourses`/`onboardingCompletedAt` first-course side effects from the single-course create route.
- Content only for now — no pricing, no PDF/file import (schema requires an actual upload, not a CSV URL), no onboarding-modal entry point yet (admin page only).
- Verified live on staging with two hand-built sample CSVs (exact template headers, and a deliberately-aliased-header file to exercise auto-detection): happy path, duplicate-title renaming, empty-lesson flagging, and the plan-limit skip path all confirmed correct. Found and fixed two small bugs in the process — a grammar slip and a raw `[object Object]` render when an API error body isn't the route's own `{error: string}` shape (e.g. a platform firewall block).

## August 6, 2026 — Courses now discoverable in the AuthorLoft Bookstore

Third step of the dual book-author / course-creator promotion strategy. Scoped as a first pass, not full parity with books — Course has no genre or rating tables yet, so this is a separate section, not merged into the book catalog/filter grid (unified filtering deferred, see `docs/FEATURE_BACKLOG.md`):

- New `Course.listInBookstore` field (mirrors `Book.listInBookstore`), with the same "List in AuthorLoft Bookstore" toggle in the course editor (edit mode only, STANDARD+ gated the same way the book toggle already is) and the same `bookstoreListingLimit` enforcement on `PUT /api/admin/courses/[id]`.
- New `getBookstoreCourses()` in `lib/bookstore.ts` and a lightweight `BookstoreCourseCard` component (cover, title, author, price — no genre/rating UI since those don't exist for courses).
- `/bookstore` now shows a "Courses from Independent Creators" section (only rendered once at least one course opts in) ahead of the existing "Browse All Books" catalog.
- Logged follow-up work in the backlog: course categories/taxonomy (needed before unified genre browsing or Books/Courses filter tabs make sense), course ratings, and adding courses to the page's JSON-LD structured data.

## August 6, 2026 — Courses and Bundles now show in the dashboard's "Your Site Pages" card

`getAuthorSitePages()` (`lib/site-pages.ts`), which builds the pill list in the dashboard's "Your Site Pages" card, only knew about Home/Books/Specials/Flip Books/News/custom pages/About/Contact/Media Kit — Courses and Bundles were never added even though both have real public routes (`/courses`, `/bundles`) and their own nav toggles. A course creator turning on the Courses nav (from Admin -> Pages, or automatically via the onboarding fix from earlier today) had no quick link to their live course page from the dashboard. Added both, gated the same way Media Kit already was (`plan.coursesEnabled`/`bundlesEnabled` AND the nav toggle both true), so the pill only appears once the page is actually reachable on the live site.

## August 6, 2026 — Super Admin Feature Gates page was missing 4 real gates

`feature-config-form.tsx` has its own manually-maintained `FEATURES` list for display, separate from the actual source of truth (`DEFAULT_GATES` in `lib/feature-gates.ts`) that the sidebar/command-palette/cascade logic all read from. The two lists had drifted: Courses, Bundles, Promote, and Reader Feedback all had real, functioning gates but weren't in the UI list, so a super admin had no way to see or change their tier from Super Admin → Feature Gates — the exact reason yesterday's `/admin/courses` STANDARD-lock was hard to spot and fix from the UI. Added all four to the display list with matching icons; no logic changed, this was a display-only gap.

## August 6, 2026 — Two more course-creator onboarding bugs: stale dismiss flag, third gating layer

Found testing a fresh signup through the course-creator onboarding path:

- **Onboarding modal silently skipped on new accounts**: `onboarding-controller.tsx` stored its "already dismissed" flag under one global `localStorage` key (`al_onboarding_dismissed`) shared by every account in the browser, instead of scoping it per author. Dismissing/completing onboarding on one test account silently suppressed the modal for every other account signed into afterward in the same browser — a real bug for anyone managing or testing multiple accounts, not just a test artifact. Now scoped to `al_onboarding_dismissed_{authorSlug}`.
- **Courses still locked for FREE despite the earlier fix**: the admin sidebar/command-palette has its own independent gating layer (`lib/feature-gates.ts` `DEFAULT_GATES`, overridable via a saved `PlanFeatureConfig.gates` JSON config edited in Super Admin → Feature Gates) that's separate from `Plan.coursesEnabled`. It still had `/admin/courses` set to `"STANDARD"` in both the code default and the saved DB override, so the "Allow Courses on FREE" decision from earlier today wasn't actually visible in the sidebar — Courses rendered as a locked, unclickable nav item for FREE accounts. Fixed both layers: `DEFAULT_GATES["/admin/courses"]` → `"FREE"`, and the saved `PlanFeatureConfig` singleton updated to match via Supabase. Worth noting for future gate changes: this saved config cascades back to `Plan.coursesEnabled` on every tier whenever a super admin re-saves Feature Gates, so leaving it out of sync would have silently reverted the FREE-tier enablement the next time someone touched that settings page.

## August 6, 2026 — Courses now available on FREE plan (capped at 5), enforcement gap closed

Follow-up to the course-creator onboarding work: `Plan.coursesEnabled`/`maxCourses` existed on the schema but `/api/admin/courses` never checked them, so courses were silently creatable on every plan tier while `docs/FEATURE_MATRIX.md` documented them as STANDARD+ only and the Pages & Navigation settings UI correctly hid the Courses toggle for FREE accounts — a course-creator signing up on FREE (the onboarding default) could create a course but then couldn't find where to manage its nav visibility. Resolved by making the actual policy match the course-creator acquisition strategy rather than closing the door: FREE plan now has `coursesEnabled = true` with `maxCourses = 5` (mirrors the existing 5-book FREE cap). Added `canAddCourse()` to `plan-limits.ts` (mirrors `canAddBook()`) and wired it into `POST /api/admin/courses`, so the cap is now actually enforced for every tier, not just documented. `FEATURE_MATRIX.md` updated to show "Up to 5" for FREE instead of ❌.

## August 6, 2026 — Homepage messaging broadened to books + courses; onboarding forks by creator type

First two steps of the dual book-author / course-creator promotion strategy:

- **Homepage**: hero, pain/solution cards, problem strip, pillars, and footer CTA rewritten to speak to both book authors and course creators instead of assuming every visitor is a book author. Two new cycling hero cards ("Amazon owns your readers" / "Udemy owns your students") speak directly to each audience. Nav, `/bookstore` link, and SEO title deliberately left unchanged for now.
- **Onboarding**: new `Author.creatorType` field (`"book" | "course" | "both"`, default `"book"` — informational only, doesn't gate any feature). The guided onboarding modal now opens with a "What will you create first?" choice and branches: book-only keeps the existing 2-step flow, course-only walks through a lightweight course setup (title, description, first module, first lesson) via `/api/admin/courses`, and "both" does book then course (skippable). Fixed a real gap in the process: `/api/admin/courses` POST never stamped `onboardingCompletedAt`, so a course-first signup would have seen the onboarding modal forever — it now mirrors the same stamp the books route already had. The dashboard's fallback checklist (`onboarding-controller.tsx`) also adapts its nudge based on `creatorType`. Both content types stay fully available in admin regardless of the initial choice — nothing is gated by it.
- Note for follow-up: `Plan.coursesEnabled` / `Plan.maxCourses` exist on the schema but `/api/admin/courses` doesn't check them — courses are currently creatable on every plan tier including FREE, despite `docs/FEATURE_MATRIX.md` listing them as STANDARD+. Pre-existing gap, not introduced here — flagged for a decision on whether to wire up the gate or update the docs. **Resolved same day, see below.**

## August 6, 2026 — Fixed course lesson formatting; full-course print/download export

Two fixes to the SDLC course content and rendering, then the deferred PDF-export feature:

- The `/learn` page rendered lesson HTML with `prose prose-gray` classes, but the Tailwind Typography plugin was never installed, so paragraph/heading/list spacing silently collapsed under Preflight's reset. Switched to the site's existing `.rich-content` class (already used by blog/news/guides/etc.) and added the `sanitize()` call every other rich-text render site already applies.
- Two of the SDLC course's 24 lessons ("What Is the SDLC and Why It Matters", "SDLC Models and Methodologies") had leftover LLM-assistant preamble text (`"Here's the enhanced version..."` + a stray `---`) saved directly into `contentHtml`, plus dash/number "lists" typed as plain paragraphs instead of real `<ul>`/`<ol>` markup. Cleaned both in place via Supabase — content preserved, just the artifacts removed and lists properly structured. The other 22 lessons were already solid and left untouched.
- Shipped the course-lesson-PDF-export item from the backlog: a new `Course.allowDownload` toggle (admin course editor, default on) controls whether a "Print / Download full course" action appears on the course detail page and the `/learn` sidebar. It links to a new `/courses/[slug]/print` view that assembles every module/lesson the visitor has access to (same preview/enrollment-token check as `/learn`) into one document with a table of contents, then lets the browser's native Print/Save-as-PDF handle the export — reusing the print-button + `@media print` pattern already live on blog posts. Video lessons show as a reference link rather than an embedded/downloadable video (no legitimate way to bundle someone else's YouTube/Vimeo video). A true server-rendered branded `.pdf` (via the `@react-pdf/renderer` dependency already used for the media-kit PDF) remains a possible follow-up, not built yet.

## August 6, 2026 — Course lessons can now have a downloadable attachment

Fixed the free-preview eyeball, dashboard onboarding false-positives, and pre-order book completeness bugs from earlier today, then added the actual feature request behind them: authors can attach an optional downloadable file (worksheet, slide deck, cheat sheet) to any course lesson. Uses the `CourseLesson.fileKey`/`fileName` fields that already existed in the schema but were never wired up. New `/api/admin/upload/course-file` endpoint (private `course-files` Supabase bucket, 50MB cap, PDF/Office/ZIP/text) plugs into the course editor's lesson rows; a new gated `/api/courses/lesson-resource/[lessonId]` route delivers it via a short-lived signed URL, using the exact same preview-lesson/enrollment-token access check the `/learn` page already enforces. Deferred: exporting lesson text to PDF (video lessons would show the source URL as a link, not an embedded/downloadable video) — logged in `docs/FEATURE_BACKLOG.md`, no PDF library in the codebase yet.

## August 6, 2026 — Seeded Anthony Bedford's first Author Course: "The Software Development Lifecycle: A Practical Guide"

Content-only change (no schema/code changes — the `Course`/`CourseModule`/`CourseLesson` tables already existed). Authored and inserted a full free, published course for `apbedford` (Anthony Bedford) covering the SDLC end to end: 7 modules (Introduction to the SDLC; Requirements Gathering & Planning; System Design & Architecture; Development & Code Quality; Testing & Quality Assurance; Deployment & CI/CD; Maintenance & Continuous Improvement) with 24 lessons total, each with full written `contentHtml`. `navShowCourses` was left off for his site pending his own launch decision — course is reachable directly at `/courses/the-software-development-lifecycle-a-practical-guide` once nav is enabled.

## August 5, 2026 — Founding Member Offer is now a real admin control, with a saved-offer library

The dashboard's "Founding member offer — 20% off for your first 3 months" banner was fully hardcoded, and the actual checkout discount was a separate Stripe coupon ID living in an env var — the two could silently drift out of sync, and changing either required a code deploy. Added a **Founding Member Offers** panel to Super Admin → Coupons, backed by a new `EarlyBirdOffer` table (migrations `20260805_early_bird_offer_settings` → `20260805_early_bird_offers_table`, the latter superseding a same-day singleton-config first pass once multi-offer support was requested):

- Save any number of offer presets (name, percent off, duration, eligibility window in days since signup, optional custom headline/subtext override) and pick which existing Stripe coupon applies at checkout for monthly vs. annual — with a live preview of the exact banner copy.
- Exactly one offer is ever "live" at a time — turning one on automatically turns off whichever was previously active, so the dashboard banner slot is never ambiguous.
- Edit any saved offer in place, or duplicate one as a starting point for a new one (e.g. clone "Founding Member" into "Black Friday 2026" without retyping terms).
- Coupon fields fall back to `STRIPE_EARLY_BIRD_COUPON_MONTHLY`/`ANNUAL` env vars when left blank, so nothing changed for existing authors until an offer is actually edited.

Dashboard banner ([dashboard/page.tsx](../src/app/(admin)/admin/dashboard/page.tsx)) and checkout coupon selection ([stripe/subscribe/route.ts](../src/app/api/admin/stripe/subscribe/route.ts)) both read from whichever `EarlyBirdOffer` row has `enabled = true`.

## August 5, 2026 — Fixed dead "Dashboard" link on marketing site, gave "Sign in" real visual weight

The marketing header's "Dashboard" button (shown to logged-in authors on the homepage hero and other marketing pages, desktop + mobile) linked to bare `/admin`, which has no page — confirmed live that it was resolving to the author-site 404 ("Author Not Found"), not a normal 404. Every real admin page lives under `/admin/dashboard`; fixed all 5 occurrences across `rebrand-hero.tsx`, `hero-mobile-menu.tsx`, `marketing-nav.tsx` (×2), and `marketing-mobile-menu.tsx`. Also restyled "Sign in" (logged-out state) from low-opacity plain text into an outlined pill button matching "Start Free"'s shape, in both header variants, desktop and mobile — it existed but was easy to miss.

## August 5, 2026 — Guided catalog completion for returning authors

Addressed a new-user-experience gap: onboarding guidance previously vanished the moment an author created one book, even a title-only draft, and the only fallback ("Next Steps" card) was hidden from FREE-tier authors entirely. Added `src/lib/book-completeness.ts` as a shared "is this book reader-ready" signal (cover, description, buy link/direct-sale file) used consistently across three surfaces: the Dashboard's Next Steps card (now un-gated from plan tier, driven by real completeness instead of "a book row exists"), a "Needs: cover, description, buy link" note under any unfinished book on the Books list (plus a summary banner when any book is incomplete), and the book editor, where the 10 tabs are now grouped into Essentials / Sell / Advanced with live completion dots, and the old one-shot "book created" banner is replaced by a persistent guidance banner that only disappears once the book is actually done. Verified end-to-end on staging with a disposable test account.

## August 5, 2026 — FREE tier gets full newsletter sending; new authors get a default reply-to

Fixed a live drift: the platform-newsletter feature gate (Super Admin → Feature Gates) had `/admin/newsletter` set to `STANDARD`, so FREE-tier authors could collect subscribers via the site signup form but got a 403 trying to actually send a campaign — contradicting the pricing page and features page, which have always advertised "Newsletter campaigns ✓" for every tier. Reset the gate to `FREE` and cascaded `Plan.newsletter = true` to all three tiers in prod. Also: new authors (email/password and Google signup) now get `contactEmail` defaulted to their account email at creation, so the "new message" notification for reader contact-form submissions fires out of the box instead of silently landing only in the admin inbox until they opt in via Settings.

## August 3, 2026 — Author-site footer QR code

Every author site footer now shows a QR code linking to that author's own site, as a fourth column to the right of Quick Links. A desktop visitor can scan to carry the site to their phone, and — the case that isn't redundant on mobile — an author can hold their screen out at a signing or conference for a reader to scan. Built on `getAuthorBaseUrl()`, so it resolves to a custom domain when one is configured and otherwise the `slug.authorloft.com` subdomain, and it follows a site-URL change automatically. Rendered on a white plate because a QR needs a light quiet zone to scan reliably against the near-black footer panel. Shown at every breakpoint; no per-author toggle.

## August 1, 2026 — `{{token}}` substitution is case/whitespace-insensitive everywhere

`{{FirstName}}` (or any casing other than the exact lowercase `{{firstName}}`) silently failed to resolve in Mass Email and individual author emails — the regex only matched the literal lowercase token, so anything else sent with the raw `{{...}}` still in it. Audited every `{{token}}` substitution point in the app and fixed all three the same way: lowercase the lookup, tolerate stray whitespace inside the braces, leave the text alone if the token genuinely isn't known. Covers `mailer.ts`'s `buildBroadcastMailPayload` (Mass Email + individual author email — `{{firstName}}`), `substituteVars` (Welcome Email template — `{{firstName}}`, `{{siteUrl}}`, `{{dashboardUrl}}`), and Social Promote's `substituteTokens` (AI prompt templates — `{{book.title}}` and the rest of the dotted tokens).

## July 31, 2026 — Rich text editor for mass/individual author emails

Mass Email and the per-author send modal only had a plain textarea, so every email went out as flat, unstyled paragraphs — no bold, no links, no color. `EmailComposer`'s Body field now uses the same rich text editor already used for newsletters, book pages, and author bios (bold/italic/underline, links, text color, highlight, alignment, headings, lists). `mailer.ts` now treats the body as sanitized HTML and embeds it directly (same pattern as author newsletters) instead of escaping it as plain text split on newlines, with a plain-text fallback derived from the HTML. Also fixed a latent bug in the shared rich text editor component: it only applied its initial content on mount, so loading a saved template or clearing the body after a successful send (both set the value from outside the editor) never visibly updated the screen — added a sync effect plus a new `editable` prop so the composer can still lock editing mid-send.

## July 31, 2026 — Direct "Email {author}" CTAs + contact form reason dropdown

Readers had to already be on the Contact page to email an author — nothing on the homepage or About page pointed there directly.

- **"Email {firstName}" link added next to each homepage template's About-the-Author CTA** (classic: next to "Meet the Author"; cinematic: next to "The full story"; bold/minimal: next to "Full biography") — all four templates, since any author could be on any one of them. Links straight to `/contact`, not a `mailto:` — keeps the reader on-site and routes through the author's configured contact form.
- **Same "Email {firstName}" button added to the About page**, under the author photo.
- **Contact form's Subject field is now a dropdown** (Reader Question / Newsletter / Blog Information / Book Discussion / Media & Press Inquiry / Speaking Engagement / Collaboration & Partnership / Rights & Permissions / Website & Technical Issue / Other) instead of free text, defaulting to Reader Question — gives authors a scannable reason instead of guessing from a blank field. The optional Website field moved below Message to match.
- **Footer newsletter button relabeled** "Subscribe to Newsletter" → "Subscribe to AuthorLoft".

## July 31, 2026 — Admin search now finds sub-page tabs, not just top-level pages

The command palette (below) initially only indexed the sidebar's top-level links, so searching "billing" found nothing more specific than the Settings page — you still had to know which tab it was under. New `src/lib/admin-search-extras.ts` catalogs every named tab across Settings, Branding, Newsletter, Help & Support, Legal Pages, and Super Admin Platform Settings, each deep-linking straight to that tab via `?tab=`. Added mount-time `?tab=` support to the three tabbed components that didn't have it yet (Branding, Legal Pages, Super Admin Settings) — matching the pattern already used by `/admin/settings`, book edit, Newsletter, and Help & Support. Also added a guidance-only "Affiliate Links / Affiliations" result, since per-book functionality (Books → a book → Affiliate tab) has no single URL to deep-link to — it explains where to go instead of 404ing.

## July 31, 2026 — Admin search (Cmd/Ctrl+K command palette)

Sidebar nav had grown to 6 admin groups + 5 super-admin groups of nested collapsibles — finding a page meant knowing which group it lived under and expanding it first. Added a search trigger at the top of the sidebar (and a global Cmd/Ctrl+K shortcut) that opens an overlay listing every reachable Admin + Super Admin destination, filterable by page or group name, with arrow-key navigation and Enter to jump. Locked (plan-gated) results show a lock icon and route to the upgrade page instead of 404ing, matching the sidebar's own gating; results are tagged by section so it's clear which zone (Admin vs. purple Super Admin) a result lives in. `NAV_GROUPS`/`SUPER_ADMIN_GROUPS` moved out of `sidebar.tsx` into `src/lib/admin-nav-groups.ts` as a shared source of truth so the sidebar and the palette can't drift apart.

## July 31, 2026 — Super Admin sidebar gets its own visual zone

The Super Admin nav block sits stacked directly under the regular Admin nav in the same sidebar (there's no separate view to switch into) — previously only the *active* link turned purple, so at rest the two sections were hard to tell apart while scanning. The whole Super Admin block (Platform Dashboard + all its groups) now sits in a persistent purple-tinted panel (background + border, both themes), its idle nav-item/group-label text is purple-toned instead of the neutral admin color, and a Shield icon sits next to the "Super Admin" heading so the cue doesn't rely on color alone.

## July 31, 2026 — Individual author emails + reusable follow-up templates

Super Admin could only email authors two ways: the system Welcome Email (auto-sent on signup) or a Mass Email broadcast to a whole plan-tier segment. There was no way to send one author a personal note. Extended the existing mass-email infrastructure instead of building a new page:

- **"Send email" action on each author row** (`/super-admin/authors`) — opens a modal to compose a one-to-one email to that author. Reuses the same compose/template UI as Mass Email.
- **Individual sends skip the "unsubscribe from announcements" footer** — since it's a personal note, not a broadcast — while still logging to Broadcast History (shown by recipient email instead of a plan badge).
- **Templates are now reusable and editable in place.** Previously "Save as template" always created a new row; templates can now be updated in place ("Update ‹name›") after loading and editing one, in addition to saving as new. Templates also carry a `category` (Welcome / Offer Help / Promotion / Re-engagement / General) shown as a badge in the picker.
- **Seeded 4 starter templates** (Personal Welcome, Offering a Hand, Special Offer, Just Checking In) so there's a usable library on day one — editable/deletable like any other template.
- **Configurable Reply-To address** (Settings → Mass Email) — both individual and mass author emails previously replied to whichever Super Admin was logged in (a personal login email). Now routes to a real AuthorLoft address set once in Settings (e.g. `authorloft@gmail.com`, optionally with `+alias` tagging to filter replies by topic); falls back to the sending admin's email if unset. `From:` stays on the Resend-verified domain — only Reply-To changes.
- Extracted the compose+template UI into a shared `EmailComposer` component (`src/components/super-admin/email-composer.tsx`) used by both Mass Email and the new per-author modal, so there's one place to extend template behavior going forward.
- **Reply-To is a dropdown of active Support Emails, not free text.** Both Mass Email's Reply-To setting and the per-author send modal now pick from Settings → Email Addresses (inactive ones excluded) instead of typing an address by hand. The per-author modal defaults to the global setting, can be overridden per send, and has its own "Save as default" action to persist that override as the new global default — matching Mass Email's save behavior.
- Schema: added nullable `recipientAuthorId`/`recipientEmail` to `PlatformBroadcast`, `category` to `BroadcastTemplate`, and `authorReplyToEmail` to `SystemConfig` (all additive, applied directly to Supabase). Also fixed `{{firstName}}` not substituting in the email **subject** line (only the body was resolved).

## July 31, 2026 — SEO crawl-report cleanup + Bing indexing block

Worked through a batch of Bing/SEO crawler reports (noindex, 404, 3xx-redirect, broken-outlink, no-outlink CSVs) and fixed what was real:

- **Vercel Firewall was blocking Bingbot.** "Bot Protection" was set to Challenge, which issues a JS challenge to any non-browser request — including verified search crawlers, since Vercel's bot verification wasn't reliably passing them through. Confirmed via curl with Bingbot's user agent (429 + `X-Vercel-Mitigated: challenge` before, clean 200 after). Switched to Log (records bot traffic, blocks nothing) in the Vercel dashboard — this was almost certainly also affecting Googlebot and social link-unfurlers, not just Bing.
- **Buy button 404 on 2 legacy books** (`build-a-solid-saas-app`, `build-vibe-scale`, both on `apbedford2`) — Direct Sales enabled + a price, but no `BookDirectSaleItem` row (pre-dates the per-format items system), so `/buy` always 404'd. It now provisions the missing item from the book's own price/format instead of 404ing.
- **`/register` served an empty page to crawlers** — the whole first render blocked on a client-side beta-status fetch, so the real HTML (logo, Terms/Privacy links, sign-in link) never shipped until JS hydrated. Now renders the real form immediately; flips to the invite-code step if beta mode turns out to be on.
- **Broken content links fixed directly in the DB**: a Guide and a News post linked to pages that were never created (`/guides/author-branding-colors-fonts-genre`, public `/help`); 8 blog posts linked to the 2 retired blog URLs (and one to a bare `http://` homepage link) that 308-redirect instead of linking straight to the canonical destination.

## July 27, 2026 — Brand-align the auth flow (de-generic pass)

Audited the codebase with the [vibecoded-design-tells](https://github.com/JCarterJohnson/vibecoded-design-tells) scanner, which ranks the visual patterns people cite when they call a site AI-generated. Fixed the findings that a real visitor actually sees:

- **The entire auth flow used stock Tailwind, not AuthorLoft's brand.** All 7 pages (login, register, forgot/reset password, verify email, accept terms) shipped with `bg-gray-50` + `bg-white rounded-2xl border-gray-200` + `#2563EB` Tailwind blue as the primary action — so signing in looked like a different product than the navy/brass/cream marketing site that sent you there, in the most generic default a generator produces. New `src/app/(auth)/auth-theme.ts` anchors the flow to the real brand: warm page field, deliberate 10px card radius (instead of the blanket `rounded-2xl`), brass primary buttons with dark-navy text, brass links and focus rings. `--accent` is now set once on the page wrapper, which the shared `Input` already consumes — so inputs, buttons, and focus states all resolve from one place instead of each hardcoding blue.
- **Emoji-as-icons replaced with real icons** — the integration strip on both marketing variants used 💳 ✉️ 📬 📊 ✨ ⚡ as UI icons; now Lucide icons in brand brass.
- **Testimonials eyebrow badge** moved off Tailwind's stock `amber-50/600` swatch onto brand brass.
- Kept deliberately: the FLIPBOOK `#7c3aed` (a real per-format colour system, not an unchosen default), the Playfair heading face (a genuine choice for a literary brand), and all admin/super-admin internals (never seen by prospects; changing them is risk without payoff).

Presentational only — no logic changed. Verified with `tsc --noEmit` and a full `next build` (239/239 pages).

## July 27, 2026 — Signup friction + author-changeable site URL

- **Removed the site-URL step from signup.** Registration was two steps: account details, then picking a permanent `slug.authorloft.com` address (with live availability checking) *before* seeing any of the product. PostHog showed tagged social traffic reaching `/register` without completing, and this was the most likely culprit — a permanent commitment asked of someone who'd just clicked a link out of curiosity. Signup is now a single step (name, email, password, terms); the API derives a slug from the author's name and de-duplicates collisions automatically.
- **Authors can now change their site URL** — Settings → Account → Site URL. This capability did **not previously exist anywhere in the product**: whatever slug you got at signup was permanent. New `GET`/`PATCH /api/admin/settings/slug` with validation, reserved-word and uniqueness checks, rate limiting (5/hour), and an audit-log entry. The UI warns that changing it breaks previously shared links, and notes that a configured custom domain is unaffected.
- **Changing your site URL no longer costs you your Google ranking.** The old address used to hard-404 after a change — every backlink dead, all accumulated search signal lost, printed QR codes broken. Retired slugs are now recorded in a new `AuthorSlugHistory` table and 308-redirect to the same path on the author's current address (`oldname.authorloft.com/books/x` → `newname.authorloft.com/books/x`), which Google honours by transferring ranking automatically. Retired slugs stay globally claimed so nobody else can take one and inherit someone's traffic. `proxy.ts` passes the pre-rewrite path via an `x-original-path` header so deep links survive. The Settings warning is now reassuring rather than alarming, with a note to add the new address in Search Console to speed propagation.
- **Fixed: reserved slugs weren't actually enforced on registration.** The `RESERVED` list (`www`, `admin`, `api`, …) lived only inside the availability-check endpoint the form calls — the register API itself never checked it, so a direct POST could claim a reserved subdomain. Extracted to `src/lib/reserved-slugs.ts` and now enforced on every path that assigns a slug. Also expanded the list, which was missing live marketing routes (`news`, `guides`, `features`, `bookstore`, `pricing`, `compare`, `demo`, `ingest`, …).

## July 17, 2026

- **Fixed: Site Traffic Analytics was silently broken since launch** — the `/admin/analytics` dashboard (PostHog page-view data) always showed 0 visitors for every author, because the site never actually sent PostHog's `$pageview` event — only 7 backend lifecycle events (signup, login, etc.) existed, no browser-side tracking snippet at all. Root-caused and fixed as a chain of issues:
  - Installed `posthog-js` client-side, consent-gated on the existing `analytics-consent` localStorage flag (honors the `/gdpr` page's no-tracking-without-consent promise); manual `$pageview` capture on route change via `usePathname()` (Next.js App Router client-side navigations don't trigger PostHog's autocapture listener)
  - CSP (`next.config.ts`) was blocking the actual network calls even after install — `connect-src`/`script-src` had no entry for PostHog's ingest or asset hosts
  - **Also found and fixed the same bug for Google Ads conversion tracking** (`AW-1803958972`) — CSP was blocking `googletagmanager.com` and `googleads.g.doubleclick.net` too, so ad conversion tracking has likely never worked either
  - Found and fixed a banner-collision bug: `ConsentBanner` (analytics opt-in) and `LegalBanner` (ToS/Privacy update notice) were both fixed to the bottom of the screen, so the consent banner was rendering invisibly underneath the legal notice — moved `ConsentBanner` to a bottom-right floating card so the two can't collide
  - Reverse-proxied PostHog through `/ingest/*` on the platform's own domain (Next.js rewrites) instead of calling `*.i.posthog.com` directly — PostHog's documented pattern for ad-blocker resilience; simplified CSP accordingly since the browser no longer talks to PostHog's domains directly
  - Fixed `capture_pageleave` silently disabling itself (defaults to tracking only if `capture_pageview` autocapture is also on, which we intentionally disabled in favor of manual capture)
  - Fixed `LegalBanner`'s invisible full-width click area (spanned the whole viewport at a higher z-index than the analytics banner, silently blocking clicks meant for it) — `pointer-events-none` on the wrapper, `pointer-events-auto` on the visible card
  - Fixed `LegalBanner` showing "we've updated our policies" to brand-new visitors who have nothing to compare against — a new `bs_seen` cookie distinguishes first-time from returning visitors; first-timers are silently acknowledged instead, reducing homepage banner clutter on the exact page whose job is converting a cold visitor

## July 5, 2026

- **Homepage hero copy — Super Admin editable** — Platform Settings → Marketing tab now has a "Homepage Hero Copy" panel to edit the hero's H1 headline (2 lines) and subheadline paragraph without a code deploy.
  - **Schema:** `PlatformSettings.heroHeadlineLine1` / `heroHeadlineLine2` / `heroSubheadline` (nullable text, singleton row).
  - **API:** `GET/PATCH /api/super-admin/marketing/hero-copy` — blank field reverts to the default AuthorLoft copy.
  - **Homepage:** `RebelHero` (`components/marketing/rebrand-hero.tsx`) accepts optional overrides, falling back to the existing hardcoded copy.
- **Homepage font consistency** — homepage section headings referenced `'Cormorant Garamond'`, which was never loaded (only Inter + Playfair Display are), so they silently fell back to Georgia while hero/pricing/testimonials rendered in Playfair. Repointed all 7 references to `var(--font-heading)` so every heading uses the same loaded serif.
- **Cleanup** — removed dead/unused files: `redesign-hero.tsx` (orphaned component), `page.backup.tsx` (stale homepage backup); untracked `tsconfig.tsbuildinfo` (build artifact, already in `.gitignore`); deleted scratch files `newHomePage06292026/` and `pricing_page_snapshot.md`.

## July 1, 2026

- **Achievement Badges** — auto-calculated badges recognizing author milestones, included on all plans:
  - **Schema:** `BadgeDefinition` (Super Admin-managed tiers per metric: books, revenue, reviews, subscribers, ARC reviews, affiliate sales, formats, bundles, courses, preorders) + `Author.showBadges` opt-out toggle. No manual/editorial badges — everything is computed live from real activity.
  - **`lib/badges.ts`** — `getAuthorBadgeMetrics()` / `getAuthorBadges()` compute an author's metrics and resolve only their highest earned tier per metric (no clutter from lower tiers).
  - **Super Admin** (`/super-admin/badges`) — enable/disable each badge tier and edit its threshold without a deploy. 16 starter badges seeded across 10 metrics.
  - **Author Settings** — single "Show badges publicly" toggle (`/api/admin/settings/badges`), on by default.
  - **Public display:** author-site About page (Achievements section) and the Bookstore's rotating Author Spotlight.
  - **Marketing:** added "Achievement Badges" to the Features page comparison matrix and all three Plan `featuresJson` records, plus the Pricing page comparison table — included on Free, Standard, and Premium.

## June 28, 2026

- **FREE plan eBook sales** — free-tier authors can now sell eBooks directly via Stripe (previously STANDARD+ only):
  - **Direct Sales gate** moved from STANDARD to FREE in feature gates; `salesEnabled = true` on the FREE plan record.
  - **Format enforcement by tier** — FREE: eBook only; STANDARD: eBook + Print; PREMIUM: all formats (eBook, Audio, Flipbook, Print). Server-side enforcement in the direct-sales POST route; admin UI format picker filtered by tier.
  - **Admin UI updated** — FREE authors see "Sell eBooks & offer Reader Magnets" banner with upgrade prompt for Print/Audio/Flipbook/Bundles/Cart. Price field and Stripe Connect setup now shown for all plans.
  - **Feature matrix & pricing page** updated — Direct Digital Sales shows "✓ eBook (Stripe)" for FREE; Sales Formats shows "eBook" for FREE; Reader Magnets and Discount Codes rows added to feature matrix.
  - **Shopping Cart** remains STANDARD+ (FREE = single-item checkout).
- **Bundles & Courses feature flags fixed** — `bundlesEnabled` and `coursesEnabled` set to `true` on STANDARD and PREMIUM plan records (were still `false` after June 27 ship, causing missing checkmarks on the features page).

## June 27, 2026

- **Author Courses — full feature** — authors can now create and sell courses (writing craft, subject expertise):
  - **Schema:** Course → CourseModule → CourseLesson hierarchy with CourseEnrollment for access control. Reuses polymorphic OrderItem (itemType: COURSE).
  - **Admin CRUD:** `/admin/courses` list, create, and edit pages with inline module/lesson editor (collapsible modules, per-lesson video URL + HTML content + free preview toggle). Sidebar entry under Sales group, gated to STANDARD tier.
  - **Checkout:** Stripe checkout extended to accept `courseId` — creates a single line item. Free courses use a separate enrollment endpoint (email collection → instant access). Webhook creates CourseEnrollment on payment.
  - **Author site display:** `/courses` listing page with cover images, module/lesson counts, and price. `/courses/[slug]` detail page with full curriculum outline, free preview badges, and buy/enroll button. `/courses/[slug]/learn` token-gated lesson viewer with sidebar navigation, YouTube/Vimeo embeds, and previous/next navigation.
  - **Feature gates:** `/admin/courses` → STANDARD, maps to `Plan.coursesEnabled`. Nav controlled by `navShowCourses` toggle.
- **Shared cover image upload** — extracted reusable `CoverUpload` component (drag-and-drop + click-to-browse + paste URL) used by book, bundle, and course admin forms.
- **Book Bundles — full feature** — authors can now package multiple book formats into discounted bundles:
  - **Schema:** 6 new models (Bundle, BundleItem, Course, CourseModule, CourseLesson, CourseEnrollment), polymorphic OrderItem with OrderItemType enum (BOOK/BUNDLE/COURSE), Plan feature flags (bundlesEnabled, coursesEnabled), Author nav toggles.
  - **Admin CRUD:** `/admin/bundles` list, create, and edit pages with interactive book format picker, savings calculator, and publish toggle. Sidebar entry under Sales group, gated to STANDARD tier.
  - **Checkout:** Stripe checkout extended to accept `bundleId` — creates a single line item at bundle price, then individual OrderItems per included format for per-book downloads.
  - **Author site display:** `/bundles` listing page with stacked cover art and savings badges, `/bundles/[slug]` detail page with included items list and direct buy button. Nav + footer updated with Bundles link (controlled by navShowBundles toggle).
  - **Feature gates:** `/admin/bundles` → STANDARD, maps to `Plan.bundlesEnabled`.
- **SEO & discoverability overhaul** — comprehensive improvements to help AuthorLoft surface in search engines and AI tool searches:
  - **Dynamic XML sitemap** (`src/app/sitemap.ts`) — covers 13 static pages, 11 solution landing pages, 4 comparison pages, and all dynamic blog/news/guide/genre content from the database.
  - **robots.txt** (`src/app/robots.ts`) — proper crawl directives allowing all public pages, blocking admin/API/auth routes.
  - **SoftwareApplication structured data** — homepage JSON-LD now includes `offers`, `featureList` (13 features), making AuthorLoft discoverable in AI tool searches and rich results.
  - **SEO config expanded** — `seo-config.ts` now covers all 11 solution landing pages (was only 6 core pages), enabling per-page OG image overrides.
  - **llms.txt updated** — tagline aligned to "Your Books. Your Readers. Your Business." positioning; added missing Quilltips comparison link.
- **Homepage & features page repositioning** — messaging changes to reinforce "complete author business platform" positioning:
  - **"Replaces" comparison strip** — new homepage section showing what AuthorLoft replaces (WordPress, Shopify, Mailchimp, Google Analytics, separate landing pages) with animated reveal cards.
  - **Problem-first feature descriptions** — features page categories now have persuasive subtitles explaining the problem each feature solves.
  - **Features page hero** — title updated to "Everything you need to own your business" with styled italic accent.
  - **Tagline refresh** — meta titles, OG tags, footer, and structured data updated to "Your Books. Your Readers. Your Business."
- **Nav unification** — hero desktop and mobile menus now match the main marketing nav structure:
  - **Hero desktop nav** — added Solutions dropdown (11 solution pages), moved FAQ to top level, restructured Resources dropdown (added Author Guides), removed anchor-only links (#how-it-works, #genres).
  - **Hero mobile menu** — unified with MarketingMobileMenu: now shows full Solutions (11 items), Resources (4 items), and proper page links instead of anchor links.
- **CTA text update** — hero CTA changed from "Take back control →" to "Start your business →".
- **Code review fixes** — corrected Standard plan price from $39.99 to $19.99 across all hardcoded references (llms.txt, llms-full.txt, mailer, landing pages, pricing meta, features JSON-LD, welcome email panel, dynamic llms-full.txt route). Made hero nav auth-aware so logged-in authors see "Dashboard" instead of "Sign in / Start free" on both desktop and mobile hero menus. Deleted orphaned `cycling-hero.tsx` and `midnight-hero.tsx` components.

## June 25, 2026

- **Newsletter polish — formatting + book tag fixes** — Follow-up fixes to the WOW template:
  - **Consistent rich-text rendering** — the email body and the compose preview now use the same sanitizer (`@/lib/sanitize`, with `<mark>` highlight support added), so paragraphs, highlighting, alignment, and colors render identically in preview and inbox.
  - **Featured book blurb** — `shortDescription` is now stripped to plain text before display (was rendering literal `<p>` tags in the email).
  - **Correct availability tag** — the featured book eyebrow + CTA now derive from book status: pre-orders show "Coming soon / Pre-order", books with a seller link show "Out now / Get the book", and books with no way to buy show a neutral "Featured / View the book" instead of implying a purchase.
  - **Uniform shelf covers** — "More on the shelf" covers now render at a fixed size (object-fit cover) instead of varying by each book's aspect ratio.
- **Newsletter "WOW" template — smart content blocks** — Extended the branded newsletter into a richer, magazine-style layout where every section auto-populates from existing data and hides when empty (no manual upkeep, no empty placeholders):
  - **Centered masthead** with brand mark + "Author newsletter" eyebrow + name + tagline, making it explicit the email is from an author the reader subscribed to (reinforced in the footer + hidden preheader).
  - **Featured book showcase** — newest published book (cover, short description, CTA), with a "More on the shelf" strip of up to 3 more books.
  - **Smart review quote** — pulls the author's curated `BookReview` for the featured book, falling back to a highly-rated APPROVED reader `BookFeedback`; hidden when no review exists.
  - **Smart special block** — reuses the author's active `Special` (respects `isActive` + `startsAt`/`endsAt` window). When multiple are live, the author picks which to feature from a dropdown on the compose screen; hidden when none are active.
  - Compose screen shows per-send toggles only for blocks that currently have content (feature books, include review, choose special). Preview mirrors exactly what will send.
- **Newsletter email redesign — branded, not generic** — Author newsletters now ship with real branding instead of a color block + floating text:
  - **Branded header** — author logo (`logoUrl`), falling back to profile photo, then initials, alongside name + `tagline`.
  - **Issue eyebrow** ("Newsletter · Month Year") and a structured body so short emails no longer float in an empty void.
  - **"Read on my site" CTA button** — the previously-missing call to action driving readers back to the author site.
  - **Latest-release strip** — optional cover + title + link to the author's newest published book, toggled per-send via a new "Include my latest book" checkbox on the compose screen (default on; hidden when the author has no books).
  - **Social row** in the footer from the author's configured social URLs.
  - **Color consistency fix** — both the sent email and the compose preview now resolve the accent via `resolveAccentColor` (theme accent + Premium custom override). Previously the send route used the legacy `accentColor` field while the preview used the theme accent, so test emails could differ from the preview.
  - Removed the unused "Email Frequency"-style dead end; the preview now mirrors the real email structure.
- **Newsletter genre targeting — fix interest segmentation** — The author newsletter Compose & Send screen filters recipients by the author's genres, but the public sign-up form was collecting interests as four hardcoded strings (`new_releases`, `specials`, `blog`), so genre-based targeting matched zero interested subscribers and the Subscribers tab showed "None" for everyone. Unified both ends on genre IDs:
  - New public `GET /api/newsletter/genres?authorId=` endpoint returns an author's genres (id + name).
  - Sign-up modal now fetches and renders the author's genres as interest checkboxes (plus an "All" option = no preference); falls back to no picker when the author has no genres. Removed the dead "Email Frequency" field (collected but never sent; no frequency-respecting scheduler exists).
  - "Empty prefs = send to everyone" behavior unchanged; selecting genres now correctly targets subscribers who chose those genres.
- **Author platform repositioning + nav clarity** — Homepage/meta now leads with platform breadth ("Your All-in-One Author Platform") instead of the narrower "own your business" framing. Author sidebar labels clarified: "Blog / News" → "Blog" (authors don't write platform News), "Email & Newsletter" → "Newsletter". Newsletter screen now defaults to the Compose & Send tab so authors land on the writing screen.
- **Search Engine Submission Tools** — New `/admin/search-engines` page under the Website sidebar group gives all authors (FREE+) a guided workflow to submit their sitemaps to Google Search Console and Bing Webmaster Tools:
  - **Site Verification** — Authors can paste Google/Bing verification meta tag codes (or the full HTML tag); the platform extracts the content value and injects `google-site-verification` / `msvalidate.01` meta tags into their author site's `<head>` via Next.js `generateMetadata`.
  - **Step-by-step guides** — Numbered walkthroughs for Google and Bing with inline copy buttons for the author's site URL and sitemap URL, plus direct links to the relevant console pages.
  - **Automatic submissions info** — Explains IndexNow auto-pings on blog publish (Bing/Yandex) and Google sitemap crawling.
  - **Dashboard link** — Site Pages card footer now links to the new Search Engines page instead of bare external links.
  - DB: `googleSiteVerification` and `bingSiteVerification` nullable columns on Author.
- **User blog SEO readiness — close all gaps** — Comprehensive SEO/GEO/AEO hardening for individual author blog sites and platform content:
  - **IndexNow for user blogs** — author blog create/update API routes now ping Bing/Yandex IndexNow on publish (previously only platform posts triggered this).
  - **Auto-generate metaDescription** — when authors leave SEO meta description blank, it auto-generates from excerpt or content (plain-text, 160-char cap on word boundary) via new `src/lib/seo-utils.ts`.
  - **Author blog listing CollectionPage JSON-LD** — added `CollectionPage` + `BreadcrumbList` structured data schemas to `[domain]/blog` index page (matching platform blog/news indexes). Also added canonical URL and OpenGraph metadata.
  - **Guides RSS feed** — new `/guides/rss.xml` endpoint with category support and RSS alternate link in guides index metadata.
  - **News RSS enrichment** — added `category`, `dc:creator`, `lastBuildDate`, and Dublin Core namespace to news RSS feed (matching blog RSS parity).
  - **Guides in platform sitemap** — `/api/internal/sitemap` now includes published guides with proper `lastmod` and priority.
  - **robots.txt + sitemap.xml rewrites** — added `next.config.ts` rewrites so `/robots.txt` → `/api/internal/robots` and `/sitemap.xml` → `/api/internal/sitemap` work reliably on all hosts.

## June 24, 2026

- **SEO/AEO structured data enrichment** — Enhanced JSON-LD schemas across all three content templates (blog, news, guides) for stronger Google/Bing rich results and AI search engine compatibility. Blog `Article` → `BlogPosting` with `wordCount`, `keywords`, `articleSection`, `inLanguage`, `isAccessibleForFree`, and `name` fields. News `NewsArticle` schema enriched with the same fields plus `seoTitle`/`metaDescription` fallbacks for `headline`/`description`. Guides `Article` schema enriched similarly. Publisher objects now include `url`. All schemas now prefer `seoTitle` over raw `title` for `headline` and `metaDescription` over `excerpt` for `description`.
- **CMS SEO field audit** — Backfilled missing `seoTitle` and `metaDescription` on 2 blog posts (epub-kindle, epub-nook), fixed "Social Medial" → "Social Media" typo in category field, tightened 3 overlong meta descriptions (arc-programs, sitemap, pre-orders), improved 3 weak SEO titles (chatgpt, direct-sales, self-publishing-vs-kdp).
- **Mobile admin table scroll fix** — Changed `overflow-hidden` to `overflow-x-auto` on 18 admin/super-admin table wrappers so tables scroll horizontally on mobile instead of clipping edit/delete buttons.
- **UI fixes** — FAQ "have more questions" email link replaced with brass contact button. Hero text "every tool" → "many tools". Feature matrix table made scrollable on mobile.

## June 23, 2026

- **SEO routing fix — `/sitemap.xml` and `/robots.txt` intermittently 404'd on the platform host.** Root cause: Next 16's metadata file routes (`app/sitemap.ts`, `app/robots.ts`) at the app root were losing the route-precedence race against the `(author-site)/[domain]` dynamic catch-all, with `[domain]` winning most of the time and returning the "Author Not Found" 404 page. Runtime logs showed one 200 in ~20 requests. Robots was hidden by a 5-hour CDN cache from an earlier deployment — once that expired, the platform robots would have started returning `Disallow: /` (the internal handler's fallback for unknown hosts), de-indexing the entire platform.
  - Collapsed both files into the existing `/api/internal/sitemap` and `/api/internal/robots` route handlers and taught them to detect platform host vs author host. Middleware now rewrites `/sitemap.xml` and `/robots.txt` for **every** host (moved above the platform-host pass-through), eliminating the routing ambiguity entirely.
  - `app/sitemap.ts` and `app/robots.ts` deleted as unreachable. Platform sitemap content (blog, news, resources, bookstore genres, comparison pages, legal) ported into the internal handler; platform robots content (full allow/disallow + Googlebot rule + sitemap pointer) likewise.
  - Vercel Firewall: a custom **Bypass** rule was added on the **www.authorloft.com** project for `/sitemap.xml` and `/robots.txt` so Bot Protection no longer challenges crawlers, IndexNow pings, or unverified SEO clients hitting these files.

- **Stripe Connect onboarding — novice-friendly guidance batch** — new authors said Stripe setup felt intimidating, so the whole flow got a calm, hand-holding pass:
  - **Help Centre — Payments & Stripe topic** rewritten and expanded. Flagship `ha06` ("How do I connect Stripe to receive payments?") rewritten as a 5-step plain-English walkthrough. Three new articles added: `ha_stripe_what` ("What is Stripe and why do I need it?" — explains the two-Stripe concept so authors stop confusing their subscription with Connect), `ha_stripe_info` ("What information will Stripe ask me for?" — previews every field so nothing feels sudden), `ha_stripe_fee` ("How does AuthorLoft's 10% platform fee work?"). Sort order reshuffled so the conceptual articles come before the how-to.
  - **Help Centre deep-linking** — `/admin/help?article=<id>` now auto-opens and scrolls to a specific article and auto-selects its parent topic. Powers the tooltip "Learn more" links and every help link on the settings page.
  - **`stripe-connect` tooltip refreshed** — content rewritten to set expectations ("about 5–10 minutes", separate from subscription); broken `learnMoreUrl` (`/admin/help#stripe-connect` — no anchor support existed) replaced with the new deep-link.
  - **Settings → Stripe Payouts copy overhaul** — "How payouts work" card rewritten in reassuring novice tone with the two-Stripe distinction up front and a "Read the full beginner's guide" link. Added a collapsible **What you'll need before you click Connect** checklist (personal details, bank, tax ID, sometimes ID photo) so authors can gather everything before starting. Added reassurance under the Connect button about progress being saved if they stop partway. Onboarding-incomplete state now links to the Stripe dashboard + the dedicated help article.
  - **Dashboard nudge banner** — new `<StripeConnectNudge />` appears on `/admin/dashboard` when an author has direct sales enabled on any book but hasn't onboarded Stripe yet. Dismissible (localStorage), links to Settings + the "What Stripe will ask for" article.

---

## June 22, 2026

- **Bookstore link in author nav (toggleable)** — author sites get a new "Bookstore" entry in the main nav (desktop + mobile) that cross-links to the AuthorLoft Bookstore on the platform, opens in a new tab with an external-link icon. New `Author.navShowBookstore` Boolean (default true, migration applied to Supabase) lets authors hide it from Pages & Navigation if they don't want to send visitors off-site.
- **Session ends when browser closes** — new client-side `SessionExpiryGuard` mounted in the shared session provider uses `sessionStorage` (auto-cleared on browser close) to detect a fresh browser open. When a leftover 24h NextAuth cookie is found, the user is silently signed out so the next interaction lands them on `/login` fresh — eliminates the stale-state errors on browser reopen. Safe in private/incognito mode and no-ops if storage is unavailable.
- **Theme polish on light palettes** — Classic + Minimal templates: section tint bumped from `accentColor + "0c"` (~5% opacity) to `"1f"` (~12%) so About/Series bands are visibly defined regardless of accent. Compact bio band on Minimal goes `"08"` → `"14"`. Four 96%-lightness theme backgrounds (nautical, aviation, scuba-diving, mountain-adventure) deepened to 93% with a touch more saturation so the base isn't stark white either.
- **Per-book QR code surfaced + features matrix** — admin Book edit: QR Code panel moved from Organisation tab to Details tab so authors find it without hunting. Public book detail page now shows a compact "Scan to share" QR in the desktop sidebar (under ISBN/pages) and the mobile meta block. New row added to `/features` matrix under Marketing & Communications: "Per-Book QR Code (download as SVG)" — all tiers.
- **Bookstore Quick View flicker fix** — modal now renders through a React portal to `document.body` so it escapes the `hover:-translate-y-0.5` transform on the Trending row's card. Previously a transformed ancestor turned `position: fixed` into "fixed within that ancestor," clipping the modal to the card bounds and producing flicker as hover toggled. Portal escapes every ancestor's containing block.
- **Pricing comparison — Quilltips column + paid-vs-paid framing** — `/pricing#comparison` now compares AuthorLoft **Standard ($19.99/mo)** against each competitor's entry paid tier (was Free vs paid). Quilltips column added between Tertulia and StoryOrigin at $4.99/mo (Plus tier). New dedicated `/compare/quilltips` SEO landing page (meta/OG, TL;DR, choose-us / choose-them, 17-row feature matrix with notes, core difference narrative, 5 FAQs) — picked up automatically by the dynamic `[competitor]` route and root sitemap.
- **Super Admin ordering controls** — up/down arrows on three admin tables that previously had a `displayOrder` / `sortOrder` column but no UI: Resources (controls homepage "Featured Resources" strip), Resource Downloads (controls public `/resources` page), and Content Categories (per type tab). Each move POSTs to a new `/reorder` endpoint that renumbers the affected list `0..n-1` in a single Prisma transaction — eliminates the duplicate-`displayOrder` no-op bug from the original swap-PATCH approach. Resources reorder also calls `revalidatePath("/")` so the homepage strip updates immediately instead of waiting up to 60s for ISR. Reorder failures now surface a visible alert so silent 401/404s aren't hidden.
- **Per-author sitemap.xml and robots.txt** — `/sitemap.xml` and `/robots.txt` now work on every author subdomain and custom domain. Middleware rewrites these paths on non-platform hosts to dedicated `/api/internal/sitemap` and `/api/internal/robots` handlers (bypassing the `(author-site)/[domain]` catch-all that was swallowing them and returning the author 404 page). The handlers read the request host header, look up the author by slug or custom domain, and emit URLs at the actual request host — works for `apbedford.authorloft.com`, `apbedford.staging.authorloft.com`, and custom domains alike. Author sitemap respects nav-visibility toggles (home, about, books + each published book, contact, blog + each published post, flip-books, custom pages). Robots disallows `/api/` and points crawlers at the sitemap. Platform `/sitemap.xml` and `/robots.txt` continue to be served by the root metadata files (unchanged).
- **Dashboard sitemap copy button** — added a one-click Copy button next to the sitemap URL pill on the "Your Site Pages" card, plus reworded the helper text to "Copy this sitemap URL and submit it to Google Search Console / Bing Webmaster Tools."
- **Cleanup — archived June 18 rebrand backups** — moved `page-original-jun18.tsx` and the `homepage-preview` route under `docs/archive/rebrand-jun18/` (with a README explaining how to restore) so the exploratory rebrand work is preserved out of the live build path.
- **UML PlantUML variants** — added `.puml` variants for the 4 architecture diagrams alongside the existing Mermaid versions in `docs/uml/`.
- **Supporting blog articles + cross-linking (Phases 4 & 5 — GEO hub-and-spoke)** — 15 new blog articles published to support pillar guides: 2 for media kits, 2 for affiliate programs, 2 for reader analytics, 2 for newsletters, 2 for ARC programs, 2 for branding/websites, 2 for self-publishing, 1 for direct sales. Each article links back to its pillar guide and relevant landing pages. All 10 guides updated with `relatedSlugsJson` cross-linking the new articles. 3 additional landing pages (book-pre-orders, author-affiliate-program, reader-analytics-for-authors) now link to their matching guides via `relatedGuideSlug`. Complete hub-and-spoke content architecture: landing pages ↔ guides ↔ blog articles.
- **Guide content published (Phase 3 — GEO pillar pages)** — 10 evergreen pillar guides published via CMS: What Is an Author Website?, What Is Direct Book Selling?, What Is an ARC Program?, What Is an Author Newsletter?, What Is Author Branding?, What Is an Author Media Kit?, What Is Book Launch Marketing?, What Is Self-Publishing?, What Is an Author Affiliate Program?, What Is Reader Analytics for Authors?. Each guide has rich HTML content with comparison tables, step-by-step instructions, 5 FAQs (generates FAQPage JSON-LD), cross-linked related blog posts, customized CTA blocks, SEO titles/descriptions/focus keywords, and category tags. Listed in llms-full.txt.
- **Solutions nav dropdown + Features page deep-dive links** — Added "Solutions" mega-dropdown to the main marketing nav (desktop: 4-group 2-column layout; mobile: full list under Solutions heading) linking all 11 commercial landing pages. Added "Explore each feature in depth" card grid to the Features page with 11 cards linking to landing pages. Cross-links landing pages from the main navigation so visitors and search engines can discover them.
- **Commercial landing pages (Phase 2 — GEO high-intent keywords)** — 11 static commercial landing pages targeting high-intent search queries: `/author-website-builder`, `/sell-books-directly`, `/book-marketing-platform`, `/author-newsletter-platform`, `/arc-management`, `/author-media-kit`, `/ai-tools-for-authors`, `/indie-author-bookstore`, `/book-pre-orders`, `/author-affiliate-program`, `/reader-analytics-for-authors`. Data-driven architecture: shared `LandingPageData` type + `LANDING_PAGES` record in `src/lib/landing-page-data.tsx`, shared `LandingPage` rendering component with brand-consistent styling (navy/bone/brass palette, MarketingPageHeader hero, check-mark bullet sections, FAQ accordion, CTA block). Each page includes WebPage + FAQPage JSON-LD with BreadcrumbList and SpeakableSpecification, full OG/Twitter meta, canonical URLs, and related guide cross-links where applicable. Added to sitemap (priority 0.8) and `llms.txt`/`llms-full.txt`. Zero new dependencies.
- **Guides infrastructure (Phase 1 — GEO content hub)** — New CMS-managed Guide content type for evergreen pillar pages that build topical authority for AI search engines. Full stack: `Guide` Prisma model + Supabase migration with GRANTs, Super Admin CRUD (list/create/edit at `/super-admin/guides`), public pages at `/guides` (index) and `/guides/[slug]` (detail). Each guide supports rich HTML content, inline FAQ section (generates FAQPage JSON-LD), related blog post slugs (auto-fetches and links published posts), customizable CTA block, cover image, SEO fields (title/description/focus keyword), and publish/draft toggle. Guide detail pages include Article + BreadcrumbList + FAQPage structured data with SpeakableSpecification. Added "Guides" to Super Admin sidebar (Marketing group), main nav Resources dropdown, mobile menu, footer, sitemap (priority 0.85), and llms.txt/llms-full.txt. IndexNow ping on publish. Zero new dependencies.
- **Codebase cleanup — dead code removal + broken link fixes** — Removed 11 orphaned/unused files: archived homepage backup (`page-original-jun18.tsx`), 3 unused lib files (`error-handler.ts`, `placeholder-data.ts`, `templates.ts`), 7 unused components (`onboarding-modal`, `action-icons`, `book-carousel`, `buy-button`, `newsletter-form`, `bookstore-hero-social`, `browser-mockup`). Fixed 2 broken links: register page "resend email" link now correctly points to `/verify-email/invalid` (was `/resend-verification` — no such route); accept-terms "sign out" link now uses NextAuth `signOut()` instead of non-existent `/api/auth/signout` route. Cleaned up 5 commented-out `@/lib/prisma` import lines in super-admin files left over from a DB module rename.
- **GEO search readiness — full structured data + AI crawler optimization** — Comprehensive Generative Engine Optimization pass to make AuthorLoft fully discoverable by AI-powered search engines (Google AI Overviews, Perplexity, ChatGPT, Claude). Changes: (1) Enhanced `llms.txt` + new `llms-full.txt` for AI crawlers with full platform description, features, pricing, and page index. (2) `WebSite` + `SearchAction` JSON-LD schema on root layout so search engines understand site-wide navigation. (3) `SoftwareApplication` schema on `/features` with tiered pricing offers. (4) `Person` JSON-LD on author about pages (`/[domain]/about`) with bio, image, social `sameAs` links, and credentials. (5) `BreadcrumbList` schema on 10+ page types: blog posts, news posts, FAQ, bookstore, bookstore genres, resources, features, pricing, and comparison pages. (6) Explicit AI bot rules in `robots.txt` for GPTBot, ChatGPT-User, ClaudeBot, PerplexityBot, Amazonbot, and Google-Extended — all allowed on public content. (7) Blog RSS feed (`/blog/rss.xml`) matching the existing news RSS. (8) Blog index metadata updated with RSS alternate link. (9) Homepage `WebPage` + `HowTo` + `FAQPage` schemas with `SpeakableSpecification`. (10) Author site `WebSite` JSON-LD on every author page layout (publisher as Person). (11) OG `article:author`, `article:section`, `article:tag` meta on blog + news posts. (12) `SpeakableSpecification` on blog Article, news NewsArticle, and FAQ page schemas. (13) Enhanced author cross-reference on book pages (Person links to about page with `sameAs` + profile image). (14) `AggregateRating` on book detail pages computed from editorial reviews + approved reader feedback.

## June 20, 2026

- **Social Promote — back-burner items shipped (Sentry + News + Abuse + Prompt tuning) + cost-ceiling precision fix** — Wired Sentry `captureException` into every FAILED generation with `feature:social-promote` + `phase:ai-generate` tags + extras (authorId, platform, model, tokens). News context now selectable in the author UI — author-context loads the 20 latest published news posts and the Step 1 card gets a third tile (📰 AuthorLoft News) with a dropdown. New hourly cron `/api/cron/social-promote-abuse-check` (schedule `15 * * * *`): groups last-24h gens by author + IP, flags any author ≥ max(20, 5×avg) and any IP ≥ 100, digests via one email to `adminAlertEmails`. Prompt tuning: SYSTEM_PROMPT now includes 6 writing rules (lead with a hook, no "delve into" / "tapestry" AI-tells, first-person when voice set, platform-native style notes) + 4 new template tokens (`book.shortDescription`, `book.description`, `news.excerpt` plus existing). Cost-ceiling fields migrated to microcents — `costWarnCentsPerDay`/`costDisableCentsPerDay` → `costWarnMicroCentsPerDay`/`costDisableMicroCentsPerDay` so admins can set test values as small as $0.0001/day; defaults preserved ($50 warn / $200 disable). Settings form accepts 4-decimal input with min=0.
- **Marketing — Features page + Roadmap cleanup + hero pacing** — Features page gets a new Social Promote section under AI & Automation (STANDARD = 6 platforms, PREMIUM = +LinkedIn/TikTok, plus sub-bullets for 14 promo types and custom voice). Roadmap pruned: removed Affiliate Payouts (shipped Jun 12) and Reader Tiers / Patreon (promoted to feature inventory); moved Dynamic OG Images out of features into roadmap. Added Author Mobile App. Hero pain-card rotation tightened from 6s → 4s.
- **UML docs** — New `docs/uml/` directory with 4 Mermaid diagrams for documentation/onboarding: architecture (Vercel + Supabase + externals + cron table), ERD (core domain + Social Promote tables), user-flow (visitor → author → reader), social-promote-sequence (generation + abuse-check + kill-switch precedence). README explains export options (mermaid.live, mermaid-cli).
- **Social Promote MVP — Session 1: data model (dev only, gated off)** — Added Prisma schema + Supabase migration for AI social post generator (Phase 1). 4 new tables (`SocialPromotePlatform`, `SocialPromoType`, `GeneratedSocialPost`, `SocialPromoteSettings`), 2 extensions (`Author.socialVoiceDescription`, `Plan.socialDailyLimit`/`socialMonthlyLimit`). RLS enabled (deny via PostgREST, Prisma bypasses), GRANTs to all 4 roles. Seeded 5 platforms (FB, IG, X, LinkedIn, TikTok) + 14 promo types + singleton settings row (feature gated off by default via `SocialPromoteSettings.enabled = false`). Plan limits set: STD 30/day 300/mo, PREM 100/day 1000/mo, FREE excluded.
- **Social Promote — hashtag chips + cost-ceiling alerts + dropdown context** — Result card now extracts every `#tag` from the generated post and shows them as removable chips. Click to strike through and remove from the copy; click again to restore. Char counter recalculates from the modified text. Cost-ceiling triggers are wired: after every successful generation, if today's spend just crossed the warn ceiling → admin alert email; if it crossed the auto-disable ceiling → `SocialPromoteSettings.enabled` flips to false (authors instantly see the unavailable card) plus a separate "auto-disabled" alert email. Stateless (uses "just crossed" math), best-effort (never blocks the gen). Recipients pulled from `SocialPromoteSettings.adminAlertEmails` or `SOCIAL_PROMOTE_ADMIN_EMAILS` env fallback. Plus: promo type dropdown on the Promote page now shows description inline (e.g. "Sale / Discount — Promote a limited-time price drop") so authors get context while picking.
- **Social Promote — UX revamp + 3 more platforms** — Promote page rebuilt for clarity: no pre-selected defaults (forces deliberate choices to prevent accidental token burn), each step is its own visually distinct card (active = purple 2px border, complete = green, pending = collapsed dim header), step gating (step 2 hidden until step 1 done, step 3 hidden until step 2 done), inline selection summaries, compact layout (platforms 4-per-row, promo type as dropdown with description below). Generate card spells out exactly what's still missing. Added "Start over" button. Reddit, Threads, Bluesky platforms added to the live DB (8 platforms total now) with platform-specific prompt addenda. Bundled polish: "Edit full promo type" link in Super Admin Prompts editor now auto-opens the edit modal for that promo via `?edit=<slug>` deep link.
- **Social Promote MVP — Session 5: Author UI live** — Authors on Standard or Premium now see a **"Promote"** entry under the Tools sidebar group, leading to `/admin/promote`. Three-step main flow: 1) pick what the post is about (one of their published books or a free-text topic), 2) pick platform (FB/IG/X/LinkedIn/TikTok — LinkedIn + TikTok shown locked with a Premium badge for Standard plans), 3) pick promo type (auto-filtered to the eligible ones for the chosen context + platform). Plus a collapsible "Your voice" card at top with a 500-char description that flavors every generation (auto-saves via new `/api/admin/social-voice` PATCH endpoint, opens by default if blank). Usage chip shows daily + monthly counts vs plan limits. Generate streams to the result card with a Copy button (hits `/api/social-promote/copied/[id]` on click — drives the copy-rate success metric) and a "Try another angle" button to regenerate same-inputs. Friendly empty states for FREE (upgrade card linking to plans), platform kill switch, and daily cost-ceiling-reached. Plus the small "Manage in Promo Types →" link added to the Super Admin Prompts editor (jumps to the matching row with a highlight ring). Feature gate added: `/admin/promote: STANDARD`. tsc clean. **Settings.enabled still defaults false — flip it in Super Admin → Social Promote → Settings to expose the feature in prod.**
- **Social Promote MVP — Session 4: AI generation backend + Prompts page (dev only, gated off)** — Core generator landed. New utility lib at `src/lib/social-promote/`: `pricing.ts` (Gemini Flash / Flash Lite / Pro pricing, cost in micro-cents), `prompt-assembly.ts` (system prompt with prompt-injection defense via `<author_data>` delimiters, token substitution for `{{book.title}}` etc., per-platform addendum, output constraints), `limits.ts` (env + DB kill switches, daily cost-ceiling check, plan-tier daily/monthly limits), `generate.ts` (orchestrator with 30s server-side timeout, full logging on success AND failure). Author endpoint at `/api/social-promote/generate` (enforces rate-limit + kill switches + entitlement + Premium-only gating + context/platform restrictions, returns post text + maxChars). Mark-copied endpoint at `/api/social-promote/copied/[id]` (drives the copy-rate success metric). Super Admin **Prompts & Test** page at `/super-admin/social-promote/prompts` — pick a promo type, edit template + description inline, "Test live" runs against any platform/book/topic with the unsaved draft, shows output + token count + cost + assembled prompt (debugging fold-out). Plus settings page now has a "How are costs calculated?" reference modal with per-gen math, daily-spend table, and recommended ceilings by stage. Cost ceiling still platform-only — auto-disable + alert emails arrive in Session 7. tsc clean. Settings.enabled still defaults `false` so this is dormant in prod; flip it after Session 5 (author UI) ships.
- **Social Promote MVP — Session 3: Settings + Generation Log (dev only)** — Two new Super Admin pages. `/super-admin/social-promote/settings` edits the singleton: kill switch (with prominent green/amber status card), model picker (Gemini Flash / Flash Lite / Pro), generation timeout, max output tokens, per-day cost ceilings (warn email + auto-disable, edited in USD), admin alert emails. `/super-admin/social-promote/log` lists `GeneratedSocialPost` rows with filters (status, platform, promo type, date range), 4 stat cards (total, success, failed, total cost), 50/page pagination, and a side-drawer preview showing the exact prompt sent to the model, output, tokens, cost, IP, and copied-state. Empty until author UI ships in Session 5. Prompts page deferred to Session 4 so "test live" can ride on top of the AI backend.
- **Social Promote MVP — Session 2: Super Admin Platforms + Promo Types CRUD (dev only)** — New "Social Promote" sidebar group with two pages: `/super-admin/social-promote/platforms` (CRUD for platform configs — name, max chars, hashtag style, prompt addendum, Premium-only flag) and `/super-admin/social-promote/promo-types` (CRUD for promo templates — prompt template with token guidance, applicable contexts, applicable platforms). Both follow the locked admin button standard (Check=Save, Plus=Add, Trash2=Delete, ghost=Cancel). Delete is blocked when any `GeneratedSocialPost` references the row — admins are told to deactivate instead. All routes guarded by `requireSuperAdminId`.
- **Homepage messaging rewrite — pain-first framing** — Rewrote all homepage copy from feature-first ("Build your author business") to pain-first ("You wrote the book. Own the business."). Hero book stack replaced with cycling pain→solution image cards (5 cards, background photos, 6s rotation). Genre section, journey, stats bar, and final CTA all rewritten. Removed "rent/renting" language in favor of "someone else's" / "middleman" framing.
- **SVG logo sitewide** — Replaced PNG logo with SVG text logo (gold "Author" + ink/bone "Loft") across homepage hero, marketing nav, midnight hero, and all legal pages (terms, privacy, GDPR, US privacy). Consistent on both light and dark backgrounds.
- **Subpage copy alignment** — Updated CTAs on blog, news, comparison pages, demo banner, and all legal pages from "Build your author site" to "Own your author business." Global layout meta description updated to pain-first framing.
- **Hero layout refinements** — Removed eyebrow pill badge, reduced hero height (92vh → 72vh), increased stats bar sizing, updated "5 minutes" to "15 minutes" throughout.

## June 18, 2026

- **Super Admin FAQ moved to Marketing** — FAQs has its own dedicated page at `/super-admin/faqs` under the Marketing sidebar group (was buried in Platform Settings → Content tab). Settings page no longer fetches or renders FAQs.
- **FAQ reorder UX** — up/down arrow buttons on each FAQ row in `FaqsPanel`; clicking swaps `sortOrder` with the adjacent item and updates the list in-place. No more opening the edit modal to change a sort number.
- **Homepage rebrand live** — Promoted `/homepage-rebrand` to the live homepage at `/`. New positioning: "author growth platform" instead of "website builder." Features: 4-step journey (Go Live → Sell → Grow → Track), integrated tools section (Stripe, Mailchimp, PostHog, Gemini), elevated AI features (6-card Premium suite). Updated metadata: OG image, Twitter card, canonical, structured data. Old homepage archived as `page-original-jun18.tsx`. Rebrand components moved to `src/components/marketing/` for reuse.

## June 17, 2026

- **FAQ category filter** — pill-chip row ("All" + each category) above the accordion on `/faq`; clicking a chip shows only that category's questions. Client-side only, no page reload.
- **Bookstore listing limit by plan tier** — new `bookstoreListingLimit` field on `Plan` (-1 = unlimited, 0 = none, n = max). Enforced server-side in the book save API; configurable per-plan via Super Admin Plan form with presets + custom input.
- **Resource download detail pages** — `/resources/[slug]` SEO landing pages for each published `ResourceDownload`, rendering the RTE `body` field with cover, description, and download button. Cards on `/resources` now link to each detail page. Added to sitemap.
- **Auto pre-order launch email** — new `autoSendLaunchEmail` opt-in toggle on the book pre-order section. A new daily cron (`/api/cron/launch-preorders`, 08:00 UTC) fires when `preOrderDate` has passed; passes a readiness gate (published + cover + buy option) before sending; flips `isPreOrder` off automatically. Manual override button unchanged.

## June 16, 2026 — Admin CRUD UI standardization (rolling)
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
Locked and applied a consistent button/icon standard across the entire admin section. Standard: **Check icon = Save/Update**, **Plus icon = Create/Add**, **Trash2 icon = Delete**, **ghost variant = Cancel** (no fill), **danger variant = muted-to-red delete** (not solid red). Rolling out in 7 commits:
- **Foundation:** reconciled `IconButton` variants; updated `ICON_BUTTON_GUIDE.md`; converted Direct Sales and Audio Previews row actions.
- **Page-level Add buttons** swept across all admin list pages (affiliate, pre-orders, resources, specials, ARC, etc.) — now consistently use accent `Button` with Plus icon.
- **Book edit tabs** fully standardized: Buy Links (retailer-links), Audio Tracks, Reviews, Direct Sales inline forms — Check on Save, ghost Cancel, Trash2+danger on Delete.
- **`button.tsx` danger variant** updated from solid red fill to muted-to-red (`text-slate-500 hover:text-red-600 hover:bg-red-50`) per CRUD style guide.
- **Special, Flip Book, Blog/News Post, Custom Pages, Media Kit, Legal Notice, Legal Editor** — all Save/Create/Delete/Cancel buttons updated to match locked standard.
- **ARC tab** — "Create ARC" gets Plus icon. **Book Excerpt** — "Save Excerpt" gets Check icon.
- **Discount Codes, Newsletter** — Cancel buttons in edit modal and send confirmation corrected from outline to ghost.
- **Settings page** — "Remove Key" buttons use `danger` variant (was outline+manual red className); "Delete Account" gets Trash2 icon; Save Key/Save New Key buttons get Check icon.
- **Super-admin Categories** — all 3 hand-rolled purple buttons converted to `Button` component: Add (Plus), Save (Check), Cancel (ghost).
- **Super-admin Coupons** — all 3 hand-rolled purple buttons converted to `Button` component: New Coupon (Plus), Create Coupon (Plus), Cancel (ghost).
- **Super-admin Author edit form** — 5 hand-rolled blue/indigo/purple buttons converted to `Button` component: Grant/Update Trial (Check), Assign Coupon (Tag), Save AI Cap (Check), Reset AI Counter (outline), Save Changes (Check).
- **Appearance page** — 2 "Apply Colour" buttons + 2 revert/reset buttons converted from hand-rolled purple to `Button` component.
- **Super-admin Resources + Resource Downloads** — Add/Save/Cancel buttons in both clients converted from hand-rolled purple to `Button` component.
- **Super-admin Blog + Plans list pages** — header "New Post" / "New Plan" nav links converted from purple to `bg-[var(--accent)]` primary button styling with Plus icon.
- **Super-admin Authors table** — confirm-delete dialog: Cancel → ghost, "Yes, delete" → danger + Trash2 + loading state.
- **`/admin-buttons` skill** added at `.claude/commands/admin-buttons.md` — run `/admin-buttons` to audit any file/directory for non-standard buttons, `/admin-buttons --fix` to auto-apply the locked standard.
- **`src/components/super-admin/` full sweep** (21 files) — the entire shared super-admin component directory (FAQs, Testimonials, Support Emails, Feature Config, Platform Post, Social Post, Welcome Email, Help Article, Help Centre Admin, Plan Form, SEO Panel, Subscribers, Social Links, Social Platform Connect, Beta Mode, AI Cap Control, Marketing Hero Image, Maintenance Toggle, Signup Notifications, Plans Table, Mass Email) — all hand-rolled purple/blue/red/gray-900 buttons converted to the locked `Button`/`IconButton` standard.

## June 16, 2026 — Book edit UX polish batch
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Sticky book title** — the accent-colored book title now stays pinned to the top of the edit screen while you scroll, so it's always clear which book you're working on.
- **Accurate first-book guidance** — the green "what to do next" banner now references the real tab names (**Direct Sales**, **Buy Links**) and correctly explains that Details/Organisation use Save Changes while other tabs save as you go (removed the inaccurate "everything auto-saves" line).
- **Unsaved-changes guard** — editing fields on Details/Organisation and then closing the tab or hitting Cancel now prompts "You have unsaved changes" instead of silently discarding them.
- **Ctrl/Cmd+S to save** the book form from anywhere on the page.
- **"Readers captured" count** — each Reader Magnet edition now shows how many readers have claimed it, right in the Direct Sales editor (powered by a `magnetLeads` count on the list API).
- **Consistent "Saved" feedback** — Direct Sales actions (add format, file upload, toggle magnet/active, edit, remove) now show a success toast, matching the "Saved ✓" confirmation on the main form.

## June 16, 2026 — Book edit UX: stay on tab after save + prominent title
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Saving a book no longer kicks you back to the book list.** On the Details/Organisation tabs, "Save Changes" now keeps you exactly where you are (same tab) and shows a brief "Saved ✓" confirmation, instead of navigating away to `/admin/books`. First save of a brand-new book still opens the edit screen as before.
- **Book title is now prominent on the edit page** — the book's name is the large, accent-colored heading (with a small "Editing book" eyebrow) so it's always clear which book you're working on.

## June 16, 2026 — Reader Magnets decoupled from Stripe + available on all plans
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Reader Magnets reworked to be simple and Stripe-independent.** A Reader Magnet is now understood as "give this edition away free in exchange for a reader's email" — it never touches Stripe, since no money changes hands. Changes:
  - **Available on every plan** (FREE/STANDARD/PREMIUM), not just paid plans. Free-plan authors see a "Free Reader Magnets" mode in the Direct Sales tab: add a downloadable format, upload a file, and it's automatically offered free (no price field, no Stripe).
  - **The full-screen "Connect Stripe" wall is gone.** The Direct Sales tab always shows the editions list + Add Format. Stripe is now a non-blocking banner that only matters for *paid* editions.
  - **Reader Magnet is a non-destructive override** (paid plans): toggling "Give it away free" on a paid edition gives it away for an email while *preserving the price* — toggle off to sell it again. Great for launch-week giveaways.
  - **Stripe enforced only where money is involved:** a paid edition can only go live (activate) and appear publicly with a paid plan **and** a connected Stripe account — so a "Buy" button never shows when the author can't receive payment. Magnets are unaffected.
  - **Public book page**: free gift button shows whenever a magnet edition with a file exists, independent of plan/Stripe/the "Enable Direct Sales" switch.
  - Files touched: public book page, `direct-sales` create/activate APIs, `DirectSalesItems` admin component, `BookForm` copy. Billing link from the Enable Direct Sales toggle (earlier today) retained.

## June 16, 2026 — QR Code Generator + Reader Magnet + US Privacy
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Book QR Code** — the Organisation tab of every book in admin now includes a **QR Code card** showing a scannable QR code that links directly to the book's public URL. One click downloads the code as an SVG file, ready to drop into bookmarks, event table cards, author swag, newsletters, or printed materials. No plan restriction — available on all tiers. *(zero schema changes; `react-qr-code` SVG component)*
- **Reader Magnet** — authors can now mark any direct sale file as a free reader magnet (toggle appears on items with a file uploaded). On the public book page, magnet items show a **"[Format] — Free"** gift button instead of a buy button. Readers click it, enter their name and email, and instantly receive a **time-limited download link** by email (7-day expiry, up to 3 downloads). The reader is simultaneously added to the author's newsletter subscriber list. Replaces the need for BookFunnel for list-building. New DB table `BookMagnetLead`; new API routes `POST /api/author/reader-magnet` and `GET /api/reader-magnet/download/[token]`; rate-limited at 5 requests/IP:email/hour. *(STANDARD and PREMIUM plans)*
- **US State Privacy page** — `/us-privacy` now live; California, Virginia, Colorado, and other state privacy rights (opt-out of sale/sharing, deletion, correction requests). Linked from the Privacy Policy and GDPR pages.

## June 16, 2026 — Sales Revenue Charts + Book Launch Mode
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Sales Revenue Charts** — three new data panels on the `/admin/sales` dashboard sitting between the stat cards and the orders table. A period selector (30 days / 90 days / 12 months) controls all three simultaneously: an **Area Chart** traces revenue day by day over the selected window, a **Horizontal Bar Chart** ranks your top 10 books by revenue earned, and a **Format Breakdown** shows the percentage split across eBook, Audio, Flip Book, and Print with progress bars. All data comes from your real completed orders — no estimates. Powered by Recharts; live-reloads on period change without a page refresh. (STANDARD and PREMIUM plans)
- **Book Launch Mode — Countdown Timer** — a new "Launch Countdown" toggle in each book's Organisation tab (Visibility & Publishing section). Enable it, set a launch date and time, save — and a live days/hours/minutes/seconds countdown appears on your public book page in your site's accent color. It counts down to the second and disappears the moment the date passes, automatically, with no further action needed. Use it alongside the existing Pre-order Coming Soon feature, or standalone for a relaunch, paperback drop, or limited-time event. (All plans)
- **Launch Toolkit panel** — a new card appears on the Organisation tab every time you edit a book. It shows a 5-point **readiness checklist** (cover uploaded, description added, genre assigned, sales or buy links configured, published or pre-order active) with a live done count so you can spot what's still missing before launch day. Below that, a pre-written **social announcement** ("🚀 My new book [Title] is live — [URL]") is ready to copy with one click for Instagram, X/Twitter, Facebook, or LinkedIn. No formatting needed.

## June 16, 2026 — Admin Books: rich Status column
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Books list Status column** — the single Published / Draft badge on the `/admin/books` list is replaced by a richer set of badges showing all five Visibility & Publishing flags at once. The primary badge reflects the real state — **Pre-order** (blue clock), **Published** (green), or **Draft** (amber). Up to three secondary badges then appear inline: **Featured** (amber star, appears when the book is the homepage hero), **Direct Sales** (blue cart, appears when direct selling is enabled), and **Bookstore** (purple store, appears when listed in the AuthorLoft Bookstore). At a glance you can see exactly how each book is configured without clicking into it.

## June 16, 2026 — Feature Matrix updated + code quality pass
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Feature Matrix** (`docs/FEATURE_MATRIX.md`) overhauled as the canonical "what's built" reference — expanded Super Admin section with 15+ previously undocumented features (Resources CMS, FAQ Manager, Content Categories, Social Poster, ARC Management, Bookstore Management, etc.); Analytics section split into stat cards vs. revenue charts; Book Launch Mode, Per-Author Social Posting, and Shareable Promo Graphics added to Upcoming; quick-reference note added at top so future sessions check the matrix first and skip the code dive
- **Code quality / security review** — all findings from a full codebase review addressed: coupon validation (allowlist for currency/duration/discount-type; percent cap at 100; name non-empty check); OG image URL validation (must be `https://` + image extension); OG upload 5 MB file-size cap before reading to memory; Stripe subscribe route merged a duplicate Prisma query; trial days display guarded against negative values; author coupon assignment API wrapped in try/catch with correct 404 vs 500 responses

## June 15, 2026 — Bookstore card cleanup: price in body, modern vertical card
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Price moved off the cover into the card body** on every card (vertical New/Trending cards + All Books list cards), shown alongside the title/author/rating data (green for "Free"). No more price chip overlapping the cover art
- **Modernized the vertical card** (New on the Shelf + Trending): a single priority badge instead of a stack, removed the "Buy on Author's Site" CTA (the whole card already links to the book), and a hairline divider + standalone "Quick view" action. Card is now a client component that self-manages its Quick View modal, so it works inside the server-rendered showcase rows
- Trending cards now expose Quick View; the All Books list cards are unchanged except for the added price

## June 15, 2026 — Bookstore "All Books" layout redesign
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Compact horizontal list cards** — the All Books catalog moved from a 4-up vertical-cover grid to a denser 3-up grid of horizontal cards (cover left; title, author, rating, genres right). Drops price + the "Buy" CTA from the card — those live in Quick View and on the book page. New `bookstore-list-card.tsx`; the curated New/Trending rows keep their vertical covers so the two zones read differently
- **Whole card + cover** still open the book (stretched link); the **author name** links to the author's site; **Quick view** fades in on hover (always visible on touch, keyboard-focusable) and opens the existing modal
- **Per-page selector** — All Books defaults to 24/page with a "Show 24 / 48 / 96" dropdown (only appears once there are more than 24 results); numbered pagination retained for SEO/deep-linking

## June 15, 2026 — Backlog batch: 5 small features
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Clickable author name on bookstore cards** — the card was a single wrapping link, so the author name couldn't be its own link. Restructured `bookstore-book-card.tsx` with a stretched-link pattern: the whole card still opens the book, while the author name links separately to the author's site. Added `authorUrl` to the bookstore data. Applies to grid + New/Trending rows
- **Bookstore quick-view modal** — a "Quick view" button on each catalog card opens a modal (cover, blurb, rating, formats, price, genres, author link, "Buy on Author's Site" CTA) without leaving the store. New `bookstore-quick-view.tsx`; state lifted into the (already client) `BookstoreGrid`; closes on backdrop/Esc with body-scroll lock. Added a stripped `description` to the bookstore data
- **Email the gated download** — unlocking an email-gated resource now also emails the lead a copy of the download link (`sendResourceDownloadEmail`), in addition to the instant link. Best-effort — never blocks the unlock
- **Saved CSV column-mapping presets** — the Book import wizard's Map step can now save/load/delete named column mappings for re-use on another CSV from the same source. Browser-local (`localStorage`, `src/lib/csv-import-presets.ts`) — no account binding, no migration
- **Publish News post → email subscribers (one-click)** — a checkbox on published News posts emails the issue (headline, excerpt, cover, read link) to confirmed `PlatformSubscriber`s, reusing the broadcast batch infra. New `POST /api/super-admin/blog/posts/[id]/email`, a platform-subscriber unsubscribe route (`/api/newsletter/unsubscribe/platform`), and a `PlatformPost.newsEmailedAt` timestamp that guards against double-sends. **DB:** additive nullable column `PlatformPost.newsEmailedAt` (apply to Supabase before promoting)

## June 15, 2026 — GEO: comparison pages (BookFunnel, StoryOrigin, Tertulia)
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Three "vs" comparison landing pages** (GEO/SEO assets from the AI-visibility plan): `/compare/bookfunnel`, `/compare/storyorigin`, `/compare/tertulia`. Each has the shared brand-band header, "choose which" cards, a feature comparison table, core-difference prose, and an FAQ section with `FAQPage` structured data (high-value for AI extraction)
- **Refactored to a single dynamic route** `/compare/[competitor]` + a `comparison-data.tsx` source of truth and a shared `ComparisonPage` component (the original static bookfunnel page was folded in). Adding a competitor is now a data-only change; `sitemap.ts` generates entries from the same list
- **Accuracy checked** against each product's real positioning (web-verified): BookFunnel = delivery/reader-magnets; StoryOrigin = author marketing toolkit (newsletter swaps — credited as its win); Tertulia = reader discovery app with a basic author site that links out to retailers. Comparisons are fair, not hit pieces
- **Meta descriptions trimmed to ≤155 chars** (the BookFunnel one was 174); brandless titles (template brands once), canonicals, OG images; pricing page links to all three
- **Cross-linking** — the pricing comparison grid's column headers (Tertulia/StoryOrigin/BookFunnel) now link to their `/compare/*` page, and each comparison page has a "← Back to pricing & comparisons" link at the top (previously only the bottom-CTA "See pricing" existed)

## June 15, 2026 — Genre page SEO title fix
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Bookstore genre `<title>` fixed** — genre pages were the only page hardcoding the brand in the top-level title, so the root `%s | AuthorLoft` template produced a doubled brand ("… | AuthorLoft Bookstore | AuthorLoft") plus a "Books Books" redundancy and dropped the apostrophe (slug-derived "Childrens" vs "Children's"). `generateMetadata` now uses the real genre name, avoids the duplicate "Books", and sets a brandless title so the template brands it once. (SEO audit also confirmed: sitemap covers all public pages incl. blog/news/genre, no admin URLs leak, robots disallows private areas, all 15 marketing pages carry canonicals)

## June 15, 2026 — Unify bookstore genre-page header
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Super Admin nav: Content Categories moved Platform → Marketing** — it powers the blog/news/resource/FAQ category dropdowns, so it sits more naturally under Marketing alongside Blog & News and Resources
- **Genre pages use the shared brand band** — `/bookstore/genre/[slug]` had its own older brown-gradient hero; it now uses the shared `MarketingPageHeader` (same navy band + `/bookstore-header.png` banner as the main Bookstore/Blog/News pages), with the genre name as the title and an "All books" breadcrumb above the grid

## June 14, 2026 — Quick wins: dashboard/nav fixes, book views, News RSS
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Dashboard "Upgrade" no longer shows on Premium** — the Current Plan card always rendered an "Upgrade" button; it now shows "Manage" on PREMIUM (and links to `?tab=billing`), "Upgrade" on FREE/STANDARD
- **Admin sidebar: Light mode + Sign Out flow with the menu** — moved them out of the pinned bottom bar into the nav flow, directly after the last menu item, so they shift up/down dynamically as groups open/close (no more fixed gap)
- **Bookstore "Trending Now" now has data** — `Book.views` was never incremented anywhere, so the views-sorted Trending row never appeared. Added a fire-and-forget view increment on author book-page visits
- **News RSS feed** — new `/news/rss.xml` (RSS 2.0, latest 50 published news posts); the `/news` page now advertises it via an `application/rss+xml` alternate link for feed-reader discovery

## June 14, 2026 — Mobile Support for Super Admin + Settings
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Feature Gates rows stack on mobile** — each gate row showed the label plus four tier buttons (FREE/STANDARD/PREMIUM/DISABLED) on one line, clipping the right-most buttons on phones. The row now stacks (`flex-col sm:flex-row`) with the buttons wrapping (`flex-wrap`), so all tiers are reachable. Verified on staging (overflow offenders 58 → 0). Desktop unchanged
- **Sidebar drawer now scrolls on mobile** — the sidebar `aside` used `min-h-screen`, so inside the fixed mobile drawer it grew taller than the viewport and the inner nav's `overflow-y-auto` never engaged, leaving the lower nav items (Super Admin section, Sign Out) unreachable. Changed to `h-full` so the aside is capped to the fixed drawer height (verified on staging: nav `scrollHeight > clientHeight`, bottom items reachable). Desktop unchanged (wrapper is content-height there, so `h-full` matches the prior `min-h-screen` behavior)
- **Super Admin is now mobile-capable** — the `/super-admin/*` layout previously rendered the 256px sidebar permanently with no hamburger, making it unusable on phones. It now reuses the author-side `AdminShell` (slide-in drawer + overlay + hamburger, responsive header/padding). Added an optional `headerBadge` slot to `AdminShell` so super-admin keeps its purple "Super Admin" badge in the top bar
- **Platform Settings sub-nav stacks on mobile** — the settings mega-page used a fixed `w-52` side rail in a row layout that squeezed content to ~140px on phones; it now stacks (`flex-col lg:flex-row`, full-width rail on mobile)
- Audit note: the author admin shell was already mobile-ready (drawer/hamburger since earlier work); most admin/super-admin data tables already use `overflow-x-auto` so they scroll horizontally on small screens. A device-width visual pass on staging is still recommended for dense tables and forms

## June 14, 2026 — Super Admin Menu Reorganization
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Super Admin nav grouped** — the flat 15-item "Super Admin" list in the sidebar is now four collapsible groups: **Authors** (All Authors, Access Requests), **Billing & Plans** (Plans, Coupons, Feature Gates), **Marketing** (Blog & News, News Subscribers, Resources, Resource Downloads, Social Media), and **Platform** (Content Categories, Genres, Help Articles, Platform Legal, Platform Settings)
- **Platform Dashboard link added** — the super-admin sidebar now has a pinned link to `/super-admin` (the platform dashboard), which previously had no nav entry
- **Renames for clarity** — "Legal" → "Platform Legal", "Help Centre" → "Help Articles" (distinguishes the super-admin content-management pages from the author-side Help & Support); "Feature Gates" given a sliders icon
- Implemented in the shared `AdminSidebar` via a new `SuperNavGroupSection` (collapsible, per-group persisted open state, no feature-gating — super admins see everything). The `/super-admin/settings` mega-page (already internally tabbed) was left as-is
- Navigation/IA only; no routes, APIs, or permissions changed

## June 14, 2026 — Admin Menu Reorganization (author side)
_(confirmed live in prod Aug 9, 2026 — via `main`/`dev` sync, PR #138)_
- **Sidebar regrouped by job-to-be-done** — replaced the old Content / Marketing / Sales / Customize / Account groups with six clearer groups: **Catalog** (Books, Series, Flip Books), **Website** (Pages, Blog/News, Appearance, Branding, Legal Pages), **Audience** (Messages, Reader Feedback, Email & Newsletter, Media Kit), **Sales** (Sales, Specials, Discount Codes, Invoices & Tax), **Tools** (AI Assistant, SEO Audit), and **Account** (Settings, Reader Privacy (GDPR), Help & Support)
- **Analytics pinned** — promoted out of the (collapsed) Marketing group to a top-level pinned link next to Dashboard, since it's high-frequency
- **Renames for findability** — "My Site Legal" → "Legal Pages" (moved into Website, distinct Scale icon vs the GDPR shield), "Privacy & GDPR" → "Reader Privacy (GDPR)"
- **Help + Contact Support merged** — `/admin/help` is now a tabbed page ("Help centre" / "Contact support"); `/admin/contact-support` redirects to `/admin/help?tab=contact`. Two top-level links become one
- **Newsletter + Email Integration merged** — `/admin/newsletter` is now a tabbed page ("Newsletter" / "Integrations"); `/admin/newsletter-integration` redirects to `/admin/newsletter?tab=integrations`. Two top-level links become one
- API routes (`/api/admin/contact-support`, `/api/admin/newsletter-integration`) and feature gates unchanged — this is navigation/IA only, no behavior changes to the underlying features

## June 12, 2026 — Mobile Layout Fixes
_(promoted to prod June 12, 2026)_
- **Homepage mobile overflow fix** — the desktop nav-links pill on the homepage hero had an inline `display: flex` that overrode its `hidden md:flex` class, forcing it to render on mobile and pushing the page ~106px past the viewport edge (hiding the mobile menu button off-screen). Removed the inline override so it's hidden below the `md` breakpoint as intended
- **Resources page mobile overflow fix** — the partner-resource card grid's `minmax(320px, 1fr)` columns overflowed narrow viewports; changed to `minmax(min(320px, 100%), 1fr)` so cards never exceed the available width
- **Homepage FAQ section mobile fix** — the FAQ section's two-column grid (`1fr 1.4fr`, intro + accordion) didn't collapse on mobile, cutting off the entire accordion column off-screen; added a `max-width: 860px` media query that stacks it to a single column, reduces section padding, and un-stickies the intro
- **Homepage testimonials mobile fix** — the secondary-testimonial-card grid (`repeat(n, 1fr)`, n≥2) didn't collapse on mobile, pushing cards past the viewport edge; added a media query collapsing it to a single column, reducing section padding, and tightening the lead-testimonial card padding
- **Sitewide grid-overflow fix** — every `minmax(Npx, 1fr)` card/feature grid on the homepage (author showcase, problem/steps/features/genres/blog sections), the pricing section, and the resources page (partner tools + free downloads) had a fixed minimum column width wider than the available space inside a `60px`-padded section on a 375px screen, causing horizontal overflow; changed all of them to `minmax(min(Npx, 100%), 1fr)` so columns never exceed the viewport
- Also restyled blog/news thumbnails to 16:9, hid the bookstore hero social row, and restyled the News filter toolbar to match the Blog page (small follow-ups from the Blog redesign work below)

## June 12, 2026 — Blog Redesign, Content Categories Cleanup
_(promoted to prod June 12, 2026)_
- **Blog index redesign** ("The Loft Journal") — `/blog` now uses an editorial 3-column card grid with category tabs, search + sort toolbar (newest/oldest/quickest/longest/A-Z), and navy/gold placeholder plates for posts without a cover image; replaces the old uneven featured-post layout (`/news` is unaffected)
- **Content Categories: News type + strict dropdowns** — added a 4th "News" tab to Content Categories so News posts get their own managed, A-Z category list separate from Blog; the Blog/News post editor's Category field is now a strict dropdown (sourced from active Content Categories, A-Z, switches list when toggling Blog/News) instead of free-text + hardcoded suggestions; FAQ admin category dropdown now only shows active categories in A-Z order; Resources and Resource Downloads admin category dropdowns now A-Z ordered too

## June 12, 2026 — Author Empowerment Sprint 1: Pre-orders, Affiliate Program, Media Kit PDF
_(promoted to prod June 12, 2026)_
- **Pre-orders / "Coming Soon"** (STANDARD+, new `pre-orders` feature gate, default ON for Standard/Premium) — books can be marked "Coming Soon" with an optional launch date (Book edit → Organisation). The public book page shows a "Notify Me" signup form instead of buy buttons until launch. Author sees signup count under Organisation and can send a one-click "Send Launch Email" to everyone who signed up (`PreOrderSignup` table, `sendPreOrderLaunchEmail`)
- **Affiliate / Referral Program** (Direct Sales required) — new "Affiliate" tab on each book lets authors enable referral links with a configurable commission (1–50%). Authors generate labeled `?ref=CODE` links; clicks are tracked automatically (`AffiliateReferral` table), and a completed Stripe sale through a referral link credits the referrer's click/sale/earnings counters via the checkout cookie + webhook attribution
- **Media Kit PDF** — `/admin/media-kit` now has a "Download PDF" button that generates a one-page press kit (bio, photo, key stats: published books, newsletter subscribers, avg rating, books sold, top genres, featured book covers) via `@react-pdf/renderer` (serverless-safe, no headless browser)
- **Public Media Kit downloads** — the author site's `/media-kit` page now has a "Download Full Media Kit (PDF)" button (public version of the admin PDF, `/api/author-site/media-kit/pdf`) and a "Download Biography (.txt)" button next to the press bio (`/api/author-site/media-kit/bio`)
- **"Coming Soon" badge fix + extension** — the caption/badge ("New Release!", "Coming Soon!", etc.) was missing from the Bold template's "More Books" grid and from the Grid/Shelf books-page layouts; now shown consistently everywhere. Pre-order books (`isPreOrder`) without a custom caption now automatically show a "Coming Soon" badge across the author site (home, books page, carousels) and on `/bookstore` cards
- **FAQ nav link** — added a direct "FAQ" link to the marketing site's top nav and mobile menu (previously only inside the "Resources ▾" dropdown)
- **"Your Site Pages" dashboard card** — admin dashboard now shows a visual list of the author's live public pages (Home, Books, About, Contact, custom pages, etc., based on nav settings) as clickable links to the live site

## June 11, 2026 — FAQ, Content Categories, Downloadable Resources, Security, Feature Gates, CSV Import
_(promoted to prod June 12, 2026)_
- **Public FAQ page** (`/faq`) grouped by category with FAQ structured data; homepage FAQ capped at 10 with a "See all FAQs" link; added to sitemap
- **Content Categories** — shared category system (blog / resource / faq) with a Super-Admin CRUD panel; dynamic category dropdowns wired into the Blog, Resources, and FAQ editors (replaces hardcoded lists)
- **Email-gated downloadable resources** — Super-Admin "Resource Downloads" CRUD (cover, RTE detail body, category, publish/email-gate toggles); public "Free Downloads" section on `/resources` grouped by category; secure proxy (`/api/downloads/[id]`) hides the raw file URL + counts downloads; one-time email gate (`al_download_unlock` cookie) captures a lead; recent-leads list in admin
- **FREE plan upgrades** — Newsletter (capture + send) and AuthorLoft Bookstore listing moved to FREE via Feature Gates (super-admin can re-tier either at any time); new `bookstore-listing` gate replaces the hardcoded STANDARD+ check
- **CSV Book Import** (`/admin/books/import`) — 4-step wizard (Upload → Map Columns → Preview → Done) for migrating authors. Auto-detects a Goodreads "Export Library" CSV or our downloadable template; column mapper for anything else. Optional "Fill missing details from ISBN" enrichment (Google Books → Open Library). Genres/Series auto-created on match; imports land as drafts for review; respects plan book limits (imports up to the remaining slots, reports the rest as skipped with an upgrade prompt)
- **"Resources ▾" nav dropdown** — groups Blog, News, FAQ, and the relabeled "Tools & Communities" directory (hero + marketing nav, desktop + mobile); declutters the top nav
- **Rich-text FAQ answers** (Tiptap) + scrollable FAQ admin modal
- **Full-image covers** — blog headers, bookstore cards, and the Cinematic featured cover now use `object-contain` (whole image shows, no edge cropping)
- **Cinematic template** — featured release cover is now a link to the book detail page with a hover zoom + accent glow
- Marketing hero subhead copy refresh
- **Security** — chose Vercel Pro Firewall over Cloudflare (DNS stays on Vercel, no migration risk): Bot Protection on + custom rate-limit rules on auth/lead/API endpoints; Cloudflare deferred unless bots persist

## June 8, 2026 — SEO
- Fixed duplicated/over-long page titles (root template was doubling "AuthorLoft")
- noindex on auth/utility pages (login, register, etc.) to clear thin-content flags
- IndexNow: instant Bing/Yandex notification when a Blog or News post is published

## June 8, 2026 — Marketing site polish
- Unified the top nav, footer, and brand-band page headers across all marketing pages (banner images on Bookstore/Blog/News; navy gradient elsewhere)
- Added mobile hamburger menus to both the shared nav and the homepage hero; made the homepage hero responsive on phones
- "Features" nav link now points to the real /features page
- Search/filter on the public Blog & News pages; searchable/sortable admin Blog & News list; category datalist in the editor
- Removed dead code from the refactors

## June 8, 2026 — AuthorLoft News
- Public `/news` page: company news/announcements archive, separate from the blog (grouped by year)
- Blog ⇄ News CMS toggle — one editor routes a post to `/blog` or `/news`
- Subscriber capture — signup forms on News page, footer, and homepage → platform subscriber list + CSV export (email sending deferred to Phase 2)
- Search/filter on News and Blog pages (keyword search, category chips, sort, year)
- Searchable + sortable Super Admin "Blog & News" list (replaced manual drag ordering)
- Category datalist in the editor (suggested + existing categories)
- "News" link added to homepage hero menu; header logos on Blog & News pages

## June 7, 2026 — Company Social Links + Bookstore polish
- Flexible company social-links system — Super Admin CRUD for any platform
- Shared marketing footer with dynamic social icons across all marketing pages
- Social Media admin reorganized into tabs (Post Content + Company Links)
- Bookstore: mission-statement hero, prominent search, "Buy on Author's Site" CTA, Premium tier features, onboarding callout

## June 6, 2026 — AuthorLoft Bookstore
- Public discovery catalog (`/bookstore`), per-book opt-in (Standard+), genre landing pages, showcase sections, full SEO, homepage hero link

## June 5, 2026 — Reader Feedback & Ratings
- Book-level, author-moderated reader ratings & feedback

## June 3, 2026 — Dynamic OG Images
- Per-page social-share image management for marketing pages

## June 1, 2026 — Coupons & Billing
- Coupon manager + author coupon assignment; early-bird coupon fixes; trial-user billing fix

## May 30, 2026 — Resources, Showcase & Blog SEO
- `/resources` page (author tools & partner directory) + Super Admin CRUD
- Author showcase promoted to hero with 3 display styles
- Blog editor SEO fields, downloadable-resource attachments + print button

## May 29, 2026 — Onboarding & Plans
- Guided 3-step onboarding wizard
- Admin-assigned trial upgrade system + trial reminder banner
- Premium custom accent-colour picker; genre palettes opened to Standard+
- "Next Steps" checklist gating

## May 25–26, 2026 — Platform Blog & Social Poster
- Platform blog: full CRUD CMS, drag-reorder, public pages, SEO integration
- Super Admin social-media poster (LinkedIn, Facebook, Instagram)
- SEO fields on author blog posts; canonical URLs + OG images sitewide

## May 24, 2026 — Onboarding Emails & Analytics
- Day-3 onboarding email, welcome modal; PostHog funnel tracking; internal-linking improvements

## May 20, 2026 — ARC Gating
- ARC (advance reader copy) management gated to Standard/Premium

## May 16, 2026 — Mass Email & Communications *(project records)*
- Broadcasts, reusable templates, compliance opt-out, welcome-email editor

## May 15, 2026 — Launch / Go-Live *(project records)*
- Production launch on live Stripe keys; Sentry + PostHog live; security audit complete; staging environment set up

> **Pre-launch baseline:** author websites, book catalog, direct sales via Stripe Connect, newsletter capture, flip books, themes, shopping cart, and audio format predate this dated window.
