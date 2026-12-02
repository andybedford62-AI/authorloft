# "What's new" banner for authors — plan (Dec 2 2026, BUILT same day)

> Built as planned: `src/lib/announcements.ts` (rules), `announcements-server.ts` (lookup), `/super-admin/announcements`, banner in `src/app/(admin)/layout.tsx`, dismiss at `POST /api/admin/announcements/[id]/dismiss`. Banner uses inline colours like the trial banner, so no dark-mode allowlist entries were needed.

## Goal

Super Admin writes a short announcement once. Authors on the chosen plans see it at the top of their admin until they dismiss it. First use: the Book Promo launch.

## What exists today

- Fixed banners only: `RenewalReminderBanner` in `src/app/(admin)/layout.tsx` and the per-page `NavVisibilityBanner`. Neither is editable from Super Admin.
- Super Admin → Mass Email (`PlatformBroadcast`) sends email, not in-app notices.

## Proposed build

**Data (new tables, one migration):**

- `Announcement`: `id`, `title`, `body` (plain text, about 200 characters), `ctaLabel?`, `ctaUrl?`, `tiers String[]` (FREE / STANDARD / PREMIUM), `startsAt`, `endsAt?`, `isActive`, `createdAt`, `updatedAt`.
- `AnnouncementDismissal`: `announcementId`, `authorId`, `dismissedAt`; unique on the pair; cascade delete with either side.
- Same migration: `GRANT SELECT ... TO anon` and full CRUD to authenticated/postgres/service_role for both tables. Apply to Supabase before pushing; copy to `prisma/migrations/`.

**Super Admin page** (`/super-admin/announcements`):

- List with status (scheduled / live / ended), audience, dismissal count.
- Create / edit form with a live preview of the banner. Admin button standard (Check, Plus, Trash2, ghost Cancel).
- Delete asks for confirmation first.

**Author side:**

- Rendered in `src/app/(admin)/layout.tsx` under the renewal banner, so it shows on every admin page.
- Server picks the newest announcement that is active, inside its dates, matches the author's plan tier, and has no dismissal row. One banner at a time.
- Dismiss (X) calls `POST /api/admin/announcements/[id]/dismiss`. The button link does not dismiss it.
- While a Super Admin is impersonating an author, show the banner but do not record a dismissal.
- Add its Tailwind classes to the admin dark-mode allowlist in `globals.css`.
- `ctaUrl`: an `/admin/...` path or a full `https://` URL; anything else is rejected.

**Tests:** tier matching, date window, dismissed not shown, impersonation not recorded, URL validation.

**Docs:** CHANGELOG; FEATURE_BACKLOG shipped list. Not on `/features` (it is a platform tool, not an author feature).

## Decisions (Andy, Dec 2 2026)

1. **Placement:** every admin page.
2. **Trial authors:** match on their current plan tier (what they can use now). At build time, check how a trial is stored (`Author.plan` vs `trialPlan`) and use the same effective tier the sidebar gates use.
3. **No end date set:** stops showing after 30 days.

## Effort

About one session: migration + Super Admin CRUD + banner + tests.
