# AuthorLoft Feature Matrix — Master Copy

**Last Updated:** August 7, 2026  
**Status:** LIVE (www.authorloft.com on Stripe LIVE keys)

> **Quick reference for AI/code sessions:** Check this file first before doing a deep code dive — it lists what is built, what tier it lives in, and what is still on the roadmap. Avoids re-discovering existing features.

---

## Overview

This document lists all features by plan tier (FREE, STANDARD, PREMIUM) organized by functional area. Use this for:
- Marketing comparison pages
- Customer emails ("Here's what you have access to…")
- Feature announcements
- Admin onboarding
- In-app feature gates

**Pricing:**
- **FREE** — Forever free, no credit card required
- **STANDARD** — $9.99/month or $99.99/year (save ~17%)
- **PREMIUM** — $39.99/month or $399.99/year (save ~17%)

Early bird / founding member discount available to FREE users within a configurable signup window (default 20% off, 3 months, 30-day window — adjustable in Super Admin → Coupons).

---

## 📚 Publishing & Content

| Feature | FREE | STANDARD | PREMIUM |
|---------|------|----------|---------|
| **Books** (create, publish) | Up to 5 | Up to 20 | Unlimited |
| **Books CSV Import** (bulk-import from Goodreads export or template, lands as drafts) | ✅ | ✅ | ✅ |
| **Pre-orders / "Coming Soon"** (launch date + reader "Notify Me" signup + launch email) | ❌ | ✅ | ✅ |
| **Blog Posts** (create, publish) | Up to 10 | Up to 100 | Unlimited |
| **Book Reviews** (reader reviews on author site) | ✅ | ✅ | ✅ |
| **Custom Book Pricing** (set per-book prices) | ✅ | ✅ | ✅ |
| **Direct Digital Sales** (via Stripe) | ✅ (eBook only) | ✅ | ✅ |
| **Reader Magnets** (give a book/file away free for a reader's email; auto-adds to subscriber list; no Stripe required) | ✅ | ✅ | ✅ |
| **Format & Price Picker** (book page: a card per format — Ebook/Paperback/Hardcover/Audiobook — with optional list price or the direct-sale price; buy panel shows buy-direct first, then only the stores that sell that format; sticky buy bar on phones) | ✅ | ✅ | ✅ |
| **Sales Formats** (when Direct Sales enabled; Print is author-fulfilled: checkout collects a shipping address in the country the buyer chose in the cart (any supported country the author's shipping zones cover), emailed to the author and shown in Sales, author sets postage per edition via shipping profiles with per-country zones in Settings; Sales has Mark as shipped + tracking and a buyer email) | eBook | eBook, Print | eBook, Audio, Flipbook, Print |
| **Buyer thank-you note** (Settings → Communications: author's own plain-text message, `{{firstName}}` supported, shown as "A note from {author}" in the order confirmation + paid course access emails; buyer replies go to the author's contact email; "Send me a test" preview; paid purchases only) | ✅ | ✅ | ✅ |
| **AuthorLoft platform fee on direct sales** (none; Stripe's own processing fee applies, paid from the author's own Stripe account) | 0% | 0% | 0% |
| **Affiliate / Referral Program** (per-book referral links, configurable commission, click + sale tracking) | ❌ | ✅ | ✅ |
| **Book Bundles** (package multiple books at a discount) | ❌ | ✅ | ✅ |
| **Author Courses** (teach writing craft / subject expertise, module+lesson structure, video embeds) | Up to 5 | Up to 25 | Unlimited |
| **Courses Import** (YouTube playlist → draft course, or one-row-per-lesson CSV; lands as drafts) | ✅ | ✅ | ✅ |
| **Music Lists** (playlists of links to YouTube/Spotify/Suno etc; nothing uploaded) | Up to 5 | Up to 20 | Unlimited |
| **Music Import** (YouTube playlist, or bulk-paste links — Tab/comma/pipe, spreadsheet-friendly) | ✅ | ✅ | ✅ |
| **Tracks per Music List** | Up to 20 | Up to 75 | Up to 500 |
| **Music Player** (docked Now Playing player with Prev/Next; Play all with YouTube auto-advance; numbered tracklist for Album/EP/Single, artwork grid for Playlists; album-level "Listen on" links; optional release date; optional per-song genre shown on track cards/rows, the player, and Bookstore music cards) | ✅ | ✅ | ✅ |
| **Music Play Counts & Likes** (every play click logged — embeds and Suno/link-out opens; public page shows listeners — one per person per day — once a track reaches 10, plus a like count; dislikes and full plays/listeners/likes/dislikes only in the admin music editor; musician's own and super-admin plays and votes not counted; stats follow the song link, so they survive edits and are shared across lists) | ✅ | ✅ | ✅ |
| **Music Sharing** (Playlist/Album/EP/Single release type; public share bar incl. phone share sheet for TikTok/Instagram; per-song `?track=` links with their own preview; admin share kit with tracked links, caption, QR) | ✅ | ✅ | ✅ |
| **Auto-Formatter** (convert an uploaded DOCX to a downloadable ePub) | ✅ | ✅ | ✅ |
| **Shopping Cart** (multi-item checkout) | ❌ | ✅ | ✅ |
| **Discount Codes** (per-book, per-bundle, per-course, or sitewide) | ✅ | ✅ | ✅ |
| **Reader Feedback & Ratings** (per book, author-moderated) | ✅ | ✅ | ✅ |
| **Coupon Manager** (create/manage discounts) | ❌ | ✅ | ✅ |
| **Audio Format** (upload & sell audio books) | ❌ | ❌ | ✅ |
| **Flip Books** (interactive PDF reader) | ❌ | ❌ | ✅ (unlimited) |

---

## 🎨 Site & Branding

| Feature | FREE | STANDARD | PREMIUM |
|---------|------|----------|---------|
| **Site URL** | authorloft.com subdomain | Subdomain + custom domain option | Subdomain + custom domain option |
| **Storage** (covers, files, images; enforced on upload since Dec 3 2026) | 100 MB | 5 GB | 50 GB |
| **Site Themes** | 3 base colour themes | 3 base + 12 book genre/style palettes + 8 music genre palettes (23 total) | 23 themes + custom accent & secondary colour |
| **Logo Upload** | ✅ | ✅ | ✅ |
| **Hero Banner** (customizable header image) | ✅ | ✅ | ✅ |
| **Hero Focus** (homepage hero showcases Books, Courses, or Music — whichever's published) | ✅ | ✅ | ✅ |
| **Bio & Contact Form** (on author site) | ✅ | ✅ | ✅ |
| **Social Links** (Instagram, Twitter, etc.) | ✅ | ✅ | ✅ |
| **About Page** (editable bio/background) | ✅ | ✅ | ✅ |
| **Legal/Disclaimer Page** (Privacy, Terms) | ✅ | ✅ | ✅ |
| **Page Builder** (create custom landing pages) | ❌ | ✅ | ✅ |
| **Appearance & Themes** (admin panel) | ✅ (3 base themes) | ✅ (+ genre/style palettes) | ✅ (+ custom accent & secondary colour, Cinematic layout) |
| **Dynamic OG Images** (per-page social cards) | ❌ | ❌ | ✅ |

---

## 📧 Marketing & Communications

| Feature | FREE | STANDARD | PREMIUM |
|---------|------|----------|---------|
| **Share Tools — books & courses** (public share bar incl. phone share sheet + QR popover on book/course pages; admin share kit with tracked links, caption, QR download, "Write a post with AI"; Copy link / View live on list rows) | ✅ | ✅ | ✅ |
| **Newsletter Signup Form** | ✅ (full campaigns) | ✅ (full campaigns) | ✅ (full campaigns) |
| **Newsletter Campaigns** (send to subscribers; starter + saved templates, autosaved drafts, send-test-to-me, `{{firstName}}` greeting (Dec 3 2026), scheduled sends; Courses / Music / Blog interest tags with one-click announce for new courses, releases and posts; new-track notices for music lists, manual or opt-in daily auto) | ✅ | ✅ | ✅ |
| **Newsletter Integration** (3rd-party) | ❌ | ✅ (Resend, etc.) | ✅ (Resend, etc.) |
| **Media Kit Page** (press kit for interviews, downloadable PDF with stats) | ❌ | ✅ | ✅ |
| **Book Promo** (one-page promo image + PDF per book: cover, blurb, QR code, social links, six colour palettes; own Feature Gate `/admin/book-promo` set in Super Admin, default STANDARD; opened to all Dec 2 2026) | ❌ | ✅ | ✅ |
| **Contact Support Form** (reach platform) | ✅ | ✅ | ✅ |
| **Reader Feedback Dashboard** (moderate ratings) | ✅ | ✅ | ✅ |
| **Testimonials Display** (social proof on site) | ✅ | ✅ | ✅ |
| **AuthorLoft Bookstore** (list books, courses *and music* in public discovery catalog at /bookstore, one Type tab switcher; courses shipped Aug 6 2026, music shipped Sept 23 2026, each its own tab, no genre/rating parity across types yet) | ✅ | ✅ | ✅ (Featured placement) |
| — **Bookstore Search & Discovery** (prominent search, featured section, genre browse) | ✅ | ✅ | ✅ (Featured ribbon + visibility priority) |
| **Achievement Badges** (auto-calculated from books/sales/reviews/courses/music lists/music listens/etc.; shown on Bookstore spotlight + author-site About page; author opt-out toggle in Settings) | ✅ | ✅ | ✅ |

---

## 🤖 AI & Automation (Premium feature)

| Feature | FREE | STANDARD | PREMIUM |
|---------|------|----------|---------|
| **AI Assistant** (20 calls/month included) | ❌ | ❌ | ✅ |
| — Book Descriptions (auto-generate) | ❌ | ❌ | ✅ |
| — Blog Ideas (brainstorm posts) | ❌ | ❌ | ✅ |
| — Marketing Copy (sales text, emails) | ❌ | ❌ | ✅ |
| — Reader Feedback (analyze reviews) | ❌ | ❌ | ✅ |
| **Bring Your Own Gemini API Key** (unlimited calls) | ✅ (admin) | ✅ (admin) | ✅ (admin) |
| **SEO Audit Tool** | ❌ | ❌ | ✅ |
| — Meta Tag Optimization | ❌ | ❌ | ✅ |
| — Keyword Density Analysis | ❌ | ❌ | ✅ |
| — Internal Link Analysis | ❌ | ❌ | ✅ |
| **Social Promote** (AI post generator at `/admin/promote` — posts about a book, course, news post, topic, or music release; course and music posts include a tracked link to the page) | ❌ | ✅ Facebook, Instagram, X, Reddit, Threads, Bluesky | ✅ All platforms + LinkedIn, TikTok |
| — 25 promo types (14 book/news/topic + 4 music: New Release, Track Spotlight, Behind the Music, Ask Listeners + 7 course: New Course Launch, Lesson Spotlight, Who This Course Is For, Behind the Course, Course Milestone, Course Sale, Try It Free) | ❌ | ✅ | ✅ |

---

## 📊 Analytics & Sales

| Feature | FREE | STANDARD | PREMIUM |
|---------|------|----------|---------|
| **Sales Dashboard** (stat cards: total revenue, this month, total orders, orders this month) | ❌ | ✅ | ✅ |
| **Sales Revenue Charts** (revenue over time, by book, by format — area + bar charts) | ❌ | ✅ | ✅ |
| **Sales Reports / Invoices** (year-filtered invoice view, downloadable CSV, discount breakdown) | ❌ | ✅ | ✅ |
| **Order History** (track each sale with customer info) | ❌ | ✅ | ✅ |
| **Buyer follow-up from Sales** ("Thank & ask for feedback" on each completed book/bundle/course order: pre-filled, editable message + a "Rate …" button per item linking to the book/course review form; sent once per order, "Send again" is explicit; replies go to the author; timing hint, never blocks) | ❌ | ✅ | ✅ |
| **Site Traffic Analytics** (PostHog: page views, referrers, countries — 7/30/90d; `/admin/analytics`) | ✅ | ✅ | ✅ |
| **Deep Reading Engagement Analytics** (per-chapter/page read depth & retention, beyond site-traffic pageviews) | ❌ | ❌ | Roadmap |
| **Review Monitoring** (aggregate Amazon/Goodreads scores) | ❌ | ❌ | Roadmap |

---

## 👤 Author Admin Dashboard

| Feature | FREE | STANDARD | PREMIUM |
|---------|------|----------|---------|
| **Dashboard** (home/overview) | ✅ | ✅ | ✅ |
| **Book Management** (CRUD, cover art) | ✅ | ✅ | ✅ |
| **Series Management** (group books) | ✅ | ✅ | ✅ |
| **Genre Management** (tag books) | ✅ | ✅ | ✅ |
| **Book Specials** (limited-time sales) | ✅ | ✅ | ✅ |
| **Blog Editor** (write/publish posts) | ✅ | ✅ | ✅ |
| **Account Settings** (email, password, profile) | ✅ | ✅ | ✅ |
| **Billing & Subscription** (manage plan) | ✅ | ✅ | ✅ |
| **Contact Support** (ticket form) | ✅ | ✅ | ✅ |
| **Appearance & Branding** (theme, logo) | ✅ | ✅ | ✅ |
| **Newsletter Settings** (list & templates) | ✅ | ✅ | ✅ |
| **Coupon Assignment** (super admin assigns codes) | ❌ | ✅ | ✅ |
| **Sales Dashboard** | ❌ | ✅ | ✅ |

---

## 🔐 Account & Security

| Feature | FREE | STANDARD | PREMIUM |
|---------|------|----------|---------|
| **Email Verification** | ✅ | ✅ | ✅ |
| **Password Reset** | ✅ | ✅ | ✅ |
| **Two-Factor Auth** (coming soon) | Roadmap | Roadmap | Roadmap |
| **API Keys** (for developers) | ❌ | ❌ | Roadmap |

---

## 🛠️ Super Admin Features

*For internal platform management (not author-facing)*

| Feature | Status | Notes |
|---------|--------|-------|
| **Author Management** | Live | Search, view, edit, suspend, assign coupons |
| **Mass Email Broadcasts** | Live | Send to FREE/STANDARD/PREMIUM segments, or a single author (personal note, reply-to = admin) |
| **What's New Announcements** | Live | Banner at the top of every author admin page for chosen plans, until each author dismisses it; start/end dates (default 30 days), on/off, dismissal counts (`/super-admin/announcements`, Dec 2 2026) |
| **Email Templates** | Live | Save, edit in place, categorize (Welcome/Support/Promotion/Re-engagement) & reuse |
| **Welcome Email Editor** | Live | Customize new-author welcome |
| **Support Email Management** | Live | Add/edit/manage platform contact emails |
| **Testimonials Manager** | Live | Add/edit/display social proof |
| **Coupon Manager** | Live | Create Stripe coupons + assign per-author; separate from author-level book discount codes |
| **Founding Member / Early Bird Offers** | Live | Save unlimited offer presets (Super Admin → Coupons); exactly one live at a time; edit, duplicate, or swap which Stripe coupon applies per billing interval — no code changes needed |
| **Blog & News CMS** | Live | One editor; "Blog Article / News" toggle routes a post to /blog or /news |
| **AuthorLoft News** | Live | Public /news archive; one-click email to platform subscribers |
| **News Subscribers** | Live | Subscribe form → platform subscriber list + CSV export |
| **Resources CMS** | Live | Downloadable resources with optional email-gate (captures leads) |
| **FAQ Manager** | Live | Dynamic FAQ page, category-grouped, sortable |
| **Content Categories** | Live | Platform-wide categories used by blog/news/resources/FAQ |
| **Social Media Poster** | Live | Platform-level: LinkedIn, Facebook, Instagram, X/Twitter (super-admin only; per-author on roadmap) |
| **Social Images (OG)** | Live | Per-page OG image override for home/blog/features/pricing/contact/resources |
| **Platform Settings** | Live | Logo, description, contact emails, testimonials, maintenance mode, AI cap |
| **Feature Gates** | Live | Toggle feature access per tier from Super Admin UI |
| **Achievement Badges Manager** | Live | Enable/disable badge tiers and edit thresholds per metric; no manual/editorial badges |
| **ARC Management** | Live | Advance Review Copy requests, per-book |
| **Bookstore Management** | Live | Genre management, bookstore opt-in per book, featured placement |
| **Billing & Subscriptions** | Live | View active subscriptions, manage Stripe integration |
| **Support Messages** | Live | View & respond to author contact requests |
| **Analytics Dashboard** | Roadmap | Platform-wide metrics, user growth |

---

## 🚀 Upcoming (Not Yet Live)

| Feature | Target Tier | ETA | Notes |
|---------|------------|-----|-------|
| **Book Launch Mode** | STANDARD/PREMIUM | In progress | Countdown timer on book page, launch checklist, social copy toolkit |
| **Per-Author Social Posting** | PREMIUM | Roadmap | Authors post to their own Instagram/X/Facebook from dashboard (OAuth per author) |
| **Shareable Promo Graphics** | STANDARD/PREMIUM | Shipped as Book Promo (Dec 2 2026) | Per-book promo image + PDF; see Book Promo row |
| **Email List Builder** | PREMIUM | Roadmap | Drag-drop forms, automation sequences |
| **Deep Reading Engagement Analytics** | PREMIUM | Roadmap | Per-chapter/page read depth & retention (distinct from the live Site Traffic Analytics — see Analytics & Sales) |
| **Review Monitoring** | PREMIUM | Roadmap | Aggregate Amazon, Goodreads reviews |
| **Reader Tiers / Patreon** | All tiers | Roadmap | Membership & exclusive content |
| **Native PDF Flipbook** | PREMIUM | Deferred | Better mobile experience for flipbook readers |
| **Two-Factor Auth** | All tiers | Roadmap | Account security |
| **API Access** | PREMIUM | Roadmap | Programmatic book/author management |

---

## 📋 Implementation Notes

### Feature Gates
Feature gates live in `src/lib/feature-gates.ts`. When adding new features:
1. Register the feature in the gates file
2. Check `canAccessFeature(userId, featureName)` in components/API routes
3. Update this matrix + memory entry

### Plan Configuration
- Plan model fields: `prisma/schema.prisma`
- Plan-specific data stored in `featuresJson` (JSON, auto-generated per tier)
- Pricing IDs: See `project_stripe_lessons.md` in memory

### Admin Feature Checks
All admin pages check `canAccessFeature()` on load. If author lacks access, they see "Upgrade required" or the feature is hidden.

### Database Migrations
All new tables require:
- Migration file in `prisma/migrations/`
- Supabase GRANT statements (see `project_supabase_grants.md`)
- Apply via `apply_migration` MCP tool (no local env vars)

---

## 📝 How to Update This Document

**When you ship a new feature:**
1. Update the relevant section above (or add a new section if needed)
2. Update this file in git: `docs/FEATURE_MATRIX.md`
3. Run the `sync-feature-matrix-html.sh` script (or manually update `AuthorLoft_Feature_Matrix.html`)
4. Save a memory entry: `project_feature_<name>.md` with implementation details
5. Update `MEMORY.md` to link the new memory entry

**Audit cadence:** Quarterly (or after major features ship)

---

## 🔗 Related Resources

- **Pricing Strategy:** `memory/project_pricing_strategy.md`
- **Feature Ideas & Roadmap:** `memory/project_feature_ideas.md`
- **Feature Landing Pages:** `memory/project_feature_landing_pages.md`
- **Stripe Setup:** `memory/project_stripe_lessons.md`
- **Supabase Grants:** `memory/project_supabase_grants.md`

---

**Questions?** Check the memory files or open an issue.
